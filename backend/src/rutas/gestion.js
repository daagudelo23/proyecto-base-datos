// Entidades con CRUD completo (crear, listar, editar y eliminar), definidas como configuracion del motor crud.js.
// Para agregar otra entidad basta copiar uno de estos bloques.
//   tabla / pk / pkTipo   tabla y clave primaria
//   desde / columnas      de donde se lista y que columnas se muestran (y por cuales se puede ordenar)
//   campos                columnas editables con su tipo, si son obligatorias y sus valores permitidos
//   ubicacion             la entidad tiene latitud, longitud y elevacion (tabla ubicacion)
//   relaciones            vinculos N:M que se reemplazan al guardar
//   mios                  en los listados, estos perfiles solo ven lo suyo
//   perfiles              quienes pueden crear, editar y eliminar (la base de datos ademas aplica sus propios permisos)
import express from 'express';
import { montarCrud } from '../crud.js';

const ENUM_VIA_TIPO = ['calle', 'avenida', 'bulevar', 'caminería', 'sendero', 'puente'];
const ENUM_VIA_COND = ['óptima', 'regular', 'deteriorada', 'con escalinatas', 'con desnivel', 'cierre total por mantenimiento'];
const ENUM_VIA_ESTADO = ['habilitada', 'en mantenimiento', 'cerrada'];
const ENUM_PARADA_MOD = ['metro', 'autobús', 'embarcadero', 'teleférico'];
const ENUM_ADECUACION = ['total', 'parcial', 'ninguna'];
const ENUM_PARADA_ESTADO = ['activa', 'en mantenimiento', 'fuera de servicio'];
const ENUM_FORMATO_3D = ['glb', 'gltf', 'obj', 'fbx', 'usdz'];

function codigoAleatorio(prefijo) {
  return `${prefijo}-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase()}`;
}

// ---------------------------------------------------------------- Vias (RF-06)
export const rutasVias = express.Router();
montarCrud(rutasVias, {
  tabla: 'via', pk: 'id_via', perfiles: ['funcionario', 'admin'],
  desde: `(SELECT v.id_via, v.tipo_via, v.condicion, v.longitud_mts, v.estado_op,
                  COALESCE((SELECT string_agg(m.nombre, ', ' ORDER BY m.nombre) FROM admite_via a
                             JOIN modalidad_desplazamiento m ON m.id_modalidad = a.id_modalidad
                            WHERE a.id_via = v.id_via), '') AS modalidades
             FROM via v) AS t`,
  columnas: ['id_via', 'tipo_via', 'condicion', 'longitud_mts', 'estado_op', 'modalidades'],
  buscarEn: ['tipo_via', 'condicion', 'estado_op', 'modalidades'],
  filtros: [{ param: 'estado_op' }, { param: 'condicion' }],
  orden: 'id_via',
  campos: {
    tipo_via: { tipo: 'texto', requerido: true, etiqueta: 'Tipo de vía', opciones: ENUM_VIA_TIPO },
    condicion: { tipo: 'texto', requerido: true, etiqueta: 'Condición', opciones: ENUM_VIA_COND },
    longitud_mts: { tipo: 'numero', requerido: true, etiqueta: 'Longitud (m)' },
    estado_op: { tipo: 'texto', etiqueta: 'Estado operativo', opciones: ENUM_VIA_ESTADO },
  },
  relaciones: [{ clave: 'modalidades', tabla: 'admite_via', fk: 'id_via', col: 'id_modalidad' }],
  eliminarSql: 'CALL eliminar_via($1)',
});

// ---------------------------------------------------------------- Paradas de transporte (RF-07)
export const rutasParadas = express.Router();
montarCrud(rutasParadas, {
  tabla: 'parada_transporte', pk: 'cod_parada', pkTipo: 'texto', perfiles: ['funcionario', 'admin'],
  desde: `(SELECT p.cod_parada, p.nombre_descrip, p.modalidad, p.tarifa, p.nivel_adecuacion, p.estado_operativo,
                  p.nombre_municipio, es.nombre_estado, v.tipo_via, v.condicion AS condicion_via
             FROM parada_transporte p JOIN via v ON v.id_via = p.id_via
             JOIN estado es ON es.id_estado = p.id_estado) AS t`,
  columnas: ['cod_parada', 'nombre_descrip', 'modalidad', 'tarifa', 'nivel_adecuacion', 'estado_operativo',
    'nombre_estado', 'nombre_municipio', 'condicion_via'],
  buscarEn: ['cod_parada', 'nombre_descrip', 'modalidad', 'nombre_estado', 'nombre_municipio'],
  filtros: [{ param: 'modalidad' }, { param: 'estado_operativo' }, { param: 'nivel_adecuacion' }],
  orden: 'cod_parada',
  campos: {
    cod_parada: { tipo: 'texto', requerido: true, etiqueta: 'Código oficial', soloCrear: true },
    nombre_descrip: { tipo: 'texto', requerido: true, etiqueta: 'Nombre' },
    modalidad: { tipo: 'texto', requerido: true, etiqueta: 'Modalidad', opciones: ENUM_PARADA_MOD },
    tarifa: { tipo: 'numero', requerido: true, etiqueta: 'Tarifa' },
    nivel_adecuacion: { tipo: 'texto', requerido: true, etiqueta: 'Adecuación', opciones: ENUM_ADECUACION },
    id_via: { tipo: 'entero', requerido: true, etiqueta: 'Vía' },
    id_estado: { tipo: 'entero', requerido: true, etiqueta: 'Estado' },
    nombre_municipio: { tipo: 'texto', requerido: true, etiqueta: 'Municipio' },
    hora_apertura: { tipo: 'hora', requerido: true, etiqueta: 'Apertura' },
    hora_cierre: { tipo: 'hora', requerido: true, etiqueta: 'Cierre' },
    estado_operativo: { tipo: 'texto', etiqueta: 'Estado operativo', opciones: ENUM_PARADA_ESTADO },
    frecuencia_min: { tipo: 'entero', requerido: true, etiqueta: 'Frecuencia (min)' },
    aforo_max: { tipo: 'entero', requerido: true, etiqueta: 'Aforo máximo' },
    tiene_techo: { tipo: 'bool' }, tiene_iluminacion: { tipo: 'bool' }, tiene_taquilla: { tipo: 'bool' },
    tiene_vigilancia: { tipo: 'bool' }, tiene_estacionamiento: { tipo: 'bool' },
  },
  ubicacion: { fk: 'id_ubicacion' },
  relaciones: [{ clave: 'hitos', tabla: 'parada_cerca_hito', fk: 'cod_parada', col: 'id_hito' }],
  eliminarSql: 'CALL eliminar_parada($1)',
});

// ---------------------------------------------------------------- Servicios de comercios (RF-11)
export const rutasServicios = express.Router();
montarCrud(rutasServicios, {
  tabla: 'servicio', pk: 'id_servicio', perfiles: ['comercio', 'admin'],
  mios: { perfiles: ['comercio'], columna: 'id_comercio' },
  desde: `(SELECT s.id_servicio, s.codigo, s.tipologia, s.descripcion, s.ubicacion, s.precio, s.disponible,
                  c.razon_social, s.id_comercio,
                  (SELECT count(*) FROM servicio_ruta sr WHERE sr.id_servicio = s.id_servicio) AS n_rutas
             FROM servicio s JOIN comercio c ON c.id_usuario = s.id_comercio) AS t`,
  columnas: ['id_servicio', 'codigo', 'tipologia', 'descripcion', 'precio', 'disponible', 'razon_social', 'n_rutas'],
  buscarEn: ['codigo', 'tipologia', 'descripcion', 'razon_social'],
  filtros: [{ param: 'tipologia' }],
  orden: 'codigo',
  campos: {
    codigo: { tipo: 'texto', requerido: true, etiqueta: 'Código' },
    id_comercio: { tipo: 'entero', requerido: true, etiqueta: 'Comercio', forzado: ['comercio'], soloCrear: true },
    tipologia: { tipo: 'texto', requerido: true, etiqueta: 'Tipo de servicio' },
    descripcion: { tipo: 'texto', etiqueta: 'Descripción' },
    ubicacion: { tipo: 'texto', etiqueta: 'Ubicación' },
    precio: { tipo: 'numero', etiqueta: 'Precio' },
    disponible: { tipo: 'bool' },
  },
  relaciones: [{ clave: 'rutas', tabla: 'servicio_ruta', fk: 'id_servicio', col: 'id_ruta' }],
  antesEliminar: async (c, id) => {
    await c.query('DELETE FROM servicio_ruta WHERE id_servicio = $1', [id]);
    await c.query('DELETE FROM experiencia_servicio WHERE id_servicio = $1', [id]);
  },
});

// ---------------------------------------------------------------- Experiencias promocionales
export const rutasExperiencias = express.Router();
montarCrud(rutasExperiencias, {
  tabla: 'experiencia', pk: 'id_experiencia', perfiles: ['comercio', 'admin'],
  mios: { perfiles: ['comercio'], columna: 'id_comercio' },
  desde: `(SELECT e.id_experiencia, e.titulo, e.fecha_activacion, e.fecha_vencimiento, e.precio_total, e.descuento,
                  e.cupo_maximo, e.cod_promocional, r.nombre_ruta, c.razon_social, e.id_comercio
             FROM experiencia e JOIN ruta r ON r.id_ruta = e.id_ruta
             JOIN comercio c ON c.id_usuario = e.id_comercio) AS t`,
  columnas: ['id_experiencia', 'titulo', 'nombre_ruta', 'razon_social', 'precio_total', 'descuento', 'cupo_maximo',
    'fecha_activacion', 'fecha_vencimiento', 'cod_promocional'],
  buscarEn: ['titulo', 'nombre_ruta', 'razon_social', 'cod_promocional'],
  orden: 'fecha_vencimiento',
  campos: {
    titulo: { tipo: 'texto', requerido: true, etiqueta: 'Título' },
    fecha_activacion: { tipo: 'fecha', requerido: true, etiqueta: 'Fecha de activación' },
    descripcion: { tipo: 'texto', requerido: true, etiqueta: 'Descripción' },
    precio_total: { tipo: 'numero', requerido: true, etiqueta: 'Precio total' },
    cupo_minimo: { tipo: 'entero', requerido: true, etiqueta: 'Cupo mínimo' },
    cupo_maximo: { tipo: 'entero', requerido: true, etiqueta: 'Cupo máximo' },
    descuento: { tipo: 'numero', requerido: true, etiqueta: 'Descuento (%)' },
    fecha_vencimiento: { tipo: 'fecha', requerido: true, etiqueta: 'Fecha de vencimiento' },
    cod_promocional: { tipo: 'texto', etiqueta: 'Código promocional' },
    id_ruta: { tipo: 'entero', requerido: true, etiqueta: 'Ruta' },
    id_guia: { tipo: 'entero', requerido: true, etiqueta: 'Guía' },
    id_comercio: { tipo: 'entero', requerido: true, etiqueta: 'Comercio', forzado: ['comercio'], soloCrear: true },
  },
  relaciones: [
    { clave: 'hitos', tabla: 'experiencia_hito', fk: 'id_experiencia', col: 'id_hito' },
    { clave: 'servicios', tabla: 'experiencia_servicio', fk: 'id_experiencia', col: 'id_servicio' },
  ],
  antesEliminar: async (c, id) => {
    await c.query('DELETE FROM experiencia_hito WHERE id_experiencia = $1', [id]);
    await c.query('DELETE FROM experiencia_servicio WHERE id_experiencia = $1', [id]);
  },
});

// ---------------------------------------------------------------- Recursos tridimensionales (RF-05)
export const rutasRecursos = express.Router();
montarCrud(rutasRecursos, {
  tabla: 'recurso_tridimensional', pk: 'id_recurso', perfiles: ['funcionario', 'admin'],
  columnas: ['id_recurso', 'nombre_arch', 'tipo_formato', 'tamano_bytes'],
  buscarEn: ['nombre_arch', 'tipo_formato'],
  filtros: [{ param: 'tipo_formato' }],
  orden: 'nombre_arch',
  campos: {
    nombre_arch: { tipo: 'texto', requerido: true, etiqueta: 'Nombre del archivo' },
    tipo_formato: { tipo: 'texto', requerido: true, etiqueta: 'Formato', opciones: ENUM_FORMATO_3D },
    tamano_bytes: { tipo: 'entero', requerido: true, etiqueta: 'Tamaño (bytes)' },
  },
});

// ---------------------------------------------------------------- Puntos de anclaje de realidad aumentada (RF-04)
export const rutasAnclajes = express.Router();
montarCrud(rutasAnclajes, {
  tabla: 'pto_anclaje', pk: 'id_anclaje', perfiles: ['funcionario', 'admin'],
  desde: `(SELECT a.id_anclaje, a.id_hito, h.nombre AS hito, r.nombre_arch AS recurso, a.radio_activacion_m,
                  a.escala, a.azimut, a.inclinacion, a.rotacion
             FROM pto_anclaje a JOIN hito h ON h.id_hito = a.id_hito
             JOIN recurso_tridimensional r ON r.id_recurso = a.id_recurso) AS t`,
  columnas: ['id_anclaje', 'hito', 'recurso', 'radio_activacion_m', 'escala', 'azimut', 'inclinacion', 'rotacion'],
  buscarEn: ['hito', 'recurso'],
  filtros: [{ param: 'id_hito', tipo: 'entero' }],
  orden: 'hito',
  campos: {
    id_recurso: { tipo: 'entero', requerido: true, etiqueta: 'Recurso 3D' },
    id_hito: { tipo: 'entero', requerido: true, etiqueta: 'Hito' },
    altitud_suelo: { tipo: 'numero', requerido: true, etiqueta: 'Altitud sobre el suelo (m)' },
    azimut: { tipo: 'numero', requerido: true, etiqueta: 'Azimut (0–360)' },
    inclinacion: { tipo: 'numero', requerido: true, etiqueta: 'Inclinación (-90–90)' },
    rotacion: { tipo: 'numero', requerido: true, etiqueta: 'Rotación (0–360)' },
    radio_activacion_m: { tipo: 'numero', requerido: true, etiqueta: 'Radio de activación (m)' },
    escala: { tipo: 'numero', requerido: true, etiqueta: 'Escala' },
  },
  ubicacion: { fk: 'id_ubicacion' },
});

// ---------------------------------------------------------------- Actividades culturales
export const rutasActividades = express.Router();
montarCrud(rutasActividades, {
  tabla: 'actividad_cultural', pk: 'id_actividad', perfiles: ['funcionario', 'admin'],
  desde: `(SELECT a.id_actividad, a.id_hito, h.nombre AS hito, a.nombre, a.descripcion, a.fecha_hora_inicio, a.fecha_hora_fin
             FROM actividad_cultural a JOIN hito h ON h.id_hito = a.id_hito) AS t`,
  columnas: ['id_actividad', 'nombre', 'hito', 'descripcion', 'fecha_hora_inicio', 'fecha_hora_fin'],
  buscarEn: ['nombre', 'hito', 'descripcion'],
  orden: 'fecha_hora_inicio',
  campos: {
    id_hito: { tipo: 'entero', requerido: true, etiqueta: 'Hito' },
    nombre: { tipo: 'texto', requerido: true, etiqueta: 'Nombre' },
    descripcion: { tipo: 'texto', etiqueta: 'Descripción' },
    fecha_hora_inicio: { tipo: 'fechahora', requerido: true, etiqueta: 'Inicio' },
    fecha_hora_fin: { tipo: 'fechahora', requerido: true, etiqueta: 'Fin' },
  },
});

// ---------------------------------------------------------------- Visitas a hitos (registro de paso)
export const rutasVisitas = express.Router();
montarCrud(rutasVisitas, {
  tabla: 'visita_hito', pk: 'id_visita', perfiles: ['visitante'],
  mios: { perfiles: ['visitante'], columna: 'id_visitante' },
  desde: `(SELECT v.id_visita, v.id_hito, h.nombre AS hito, v.fecha_hora_paso, v.verificada, v.id_visitante
             FROM visita_hito v JOIN hito h ON h.id_hito = v.id_hito) AS t`,
  columnas: ['id_visita', 'hito', 'fecha_hora_paso', 'verificada'],
  buscarEn: ['hito'],
  orden: 'fecha_hora_paso',
  campos: {
    id_visitante: { tipo: 'entero', requerido: true, forzado: ['visitante'], soloCrear: true },
    id_hito: { tipo: 'entero', requerido: true, etiqueta: 'Hito', soloCrear: true },
    fecha_hora_paso: { tipo: 'fechahora', etiqueta: 'Fecha y hora', ahora: true },
    // El registro de paso (check-in) lo confirma la aplicacion: queda verificado
    verificada: { tipo: 'bool', fijo: true },
  },
});

// ---------------------------------------------------------------- Evaluaciones de hitos y rutas
export const rutasEvaluaciones = express.Router();
montarCrud(rutasEvaluaciones, {
  tabla: 'evaluacion_exp', pk: 'id_evaluacion', perfiles: ['visitante'],
  mios: { perfiles: ['visitante'], columna: 'id_visitante' },
  desde: `(SELECT e.id_evaluacion, e.codigo_resena, e.tipo_evaluacion, COALESCE(h.nombre, r.nombre_ruta) AS objeto,
                  e.calificacion, e.indice_seguridad, e.opinion, e.fecha_emision, e.id_visitante
             FROM evaluacion_exp e
             LEFT JOIN visita_hito v ON v.id_visita = e.id_visita
             LEFT JOIN hito h ON h.id_hito = v.id_hito
             LEFT JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
             LEFT JOIN ruta r ON r.id_ruta = rr.id_ruta) AS t`,
  columnas: ['id_evaluacion', 'tipo_evaluacion', 'objeto', 'calificacion', 'indice_seguridad', 'opinion', 'fecha_emision'],
  buscarEn: ['objeto', 'opinion'],
  orden: 'fecha_emision',
  campos: {
    codigo_resena: { tipo: 'texto', requerido: true, generar: () => codigoAleatorio('EV') },
    id_visitante: { tipo: 'entero', requerido: true, forzado: ['visitante'], soloCrear: true },
    tipo_evaluacion: { tipo: 'texto', requerido: true, etiqueta: 'Qué evalúas', opciones: ['hito', 'ruta'], soloCrear: true },
    id_visita: { tipo: 'entero', etiqueta: 'Visita', soloCrear: true },
    id_recorrido: { tipo: 'entero', etiqueta: 'Recorrido', soloCrear: true },
    calificacion: { tipo: 'entero', requerido: true, etiqueta: 'Calificación (1 a 5)' },
    indice_seguridad: { tipo: 'entero', requerido: true, etiqueta: 'Seguridad percibida (1 a 5)' },
    opinion: { tipo: 'texto', etiqueta: 'Opinión' },
    fecha_emision: { tipo: 'fechahora', ahora: true },
  },
});
