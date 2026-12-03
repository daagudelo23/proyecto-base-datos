// Definicion de las pantallas CRUD. Cada entidad indica sus columnas, los campos de su formulario, que perfiles
// pueden crear, editar y eliminar, y las acciones por fila. El motor es compartido/crud-pagina.ts.
// Para agregar una pantalla nueva basta copiar una entidad y registrarla en ENTIDADES y NAV.
import { Entidad } from './crud-pagina';

const F = ['funcionario', 'admin'];                 // institucion y administrador
const TODOS = ['visitante', 'guia', 'comercio', 'funcionario', 'admin'];
const NIVELES = ['bajo', 'medio', 'crítico'];
const ESTADOS_HITO = ['disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente'];
const UNO_A_CINCO = ['1', '2', '3', '4', '5'];

const UBICACION = [
  { campo: 'latitud', etiqueta: 'Latitud', tipo: 'numero' as const, requerido: true, paso: 'any', ayuda: 'Entre -90 y 90 (ej. 10.5061)' },
  { campo: 'longitud', etiqueta: 'Longitud', tipo: 'numero' as const, requerido: true, paso: 'any', ayuda: 'Entre -180 y 180 (ej. -66.9146)' },
  { campo: 'elevacion', etiqueta: 'Elevación (m s. n. m.)', tipo: 'numero' as const, requerido: true, paso: 'any' },
];

// ------------------------------------------------------------------ Hitos (RF-03)
export const HITOS: Entidad = {
  clave: 'hitos', titulo: 'Hitos turísticos', url: '/api/hitos', pk: 'id_hito', ordenInicial: 'nombre',
  textoNuevo: 'Nuevo hito',
  ayuda: 'Haz clic en un hito para ver su ficha. La institución puede crear, editar y eliminar hitos.',
  columnas: [
    { campo: 'nombre', titulo: 'Hito' },
    { campo: 'nombre_estado', titulo: 'Estado' },
    { campo: 'nombre_municipio', titulo: 'Municipio' },
    { campo: 'categorias', titulo: 'Categorías' },
    { campo: 'estado_operativo', titulo: 'Estado operativo', tipo: 'estado' },
    { campo: 'calificacion_promedio', titulo: 'Calificación', tipo: 'decimal' },
    { campo: 'n_rutas', titulo: 'Rutas', tipo: 'numero' },
    { campo: 'incidencias_activas', titulo: 'Incidencias', tipo: 'numero' },
  ],
  campos: [
    { campo: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    { campo: 'territorio', etiqueta: 'Ubicación territorial', tipo: 'territorio', requerido: true,
      territorio: { estado: 'id_estado', municipio: 'nombre_municipio', parroquia: 'nombre_parroquia' } },
    ...UBICACION,
    { campo: 'estado_operativo', etiqueta: 'Estado operativo', tipo: 'select', opciones: ESTADOS_HITO, porDefecto: 'disponible' },
    { campo: 'libre_acceso', etiqueta: 'Libre acceso (sin horario)', tipo: 'bool' },
    { campo: 'hora_apertura', etiqueta: 'Hora de apertura', tipo: 'hora', visibleSi: (v) => !v['libre_acceso'] },
    { campo: 'hora_cierre', etiqueta: 'Hora de cierre', tipo: 'hora', visibleSi: (v) => !v['libre_acceso'] },
    { campo: 'categorias', etiqueta: 'Categorías', tipo: 'multi', fuente: '/api/opciones/categorias', requerido: true,
      ayuda: 'Todo hito debe tener al menos una categoría.' },
  ],
  crear: F, editar: F, borrar: F,
  filtros: [
    { param: 'id_estado', etiqueta: 'Estado', fuente: '/api/opciones/estados' },
    { param: 'estado_operativo', etiqueta: 'Estado operativo', opciones: ESTADOS_HITO },
  ],
  detalle: (f) => ['/hitos', f['id_hito']],
  nombreFila: (f) => `el hito «${f['nombre']}» (si tiene uso se cierra permanentemente en lugar de borrarse)`,
};

// ------------------------------------------------------------------ Vias (RF-06)
export const VIAS: Entidad = {
  clave: 'vias', titulo: 'Vías', url: '/api/vias', pk: 'id_via', ordenInicial: 'id_via', textoNuevo: 'Nueva vía',
  ayuda: 'Calles, avenidas, caminerías, senderos y puentes por donde pasan las rutas.',
  columnas: [
    { campo: 'id_via', titulo: 'Id', tipo: 'numero' },
    { campo: 'tipo_via', titulo: 'Tipo' },
    { campo: 'condicion', titulo: 'Condición' },
    { campo: 'longitud_mts', titulo: 'Longitud (m)', tipo: 'decimal' },
    { campo: 'estado_op', titulo: 'Estado' },
    { campo: 'modalidades', titulo: 'Modalidades que admite' },
  ],
  campos: [
    { campo: 'tipo_via', etiqueta: 'Tipo de vía', tipo: 'select', requerido: true, opciones: ['calle', 'avenida', 'bulevar', 'caminería', 'sendero', 'puente'] },
    { campo: 'condicion', etiqueta: 'Condición', tipo: 'select', requerido: true,
      opciones: ['óptima', 'regular', 'deteriorada', 'con escalinatas', 'con desnivel', 'cierre total por mantenimiento'] },
    { campo: 'longitud_mts', etiqueta: 'Longitud (m)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'estado_op', etiqueta: 'Estado operativo', tipo: 'select', opciones: ['habilitada', 'en mantenimiento', 'cerrada'], porDefecto: 'habilitada' },
    { campo: 'modalidades', etiqueta: 'Modalidades de desplazamiento', tipo: 'multi', fuente: '/api/opciones/modalidades', requerido: true,
      ayuda: 'Toda vía admite al menos una modalidad.' },
  ],
  crear: F, editar: F, borrar: F,
  filtros: [
    { param: 'estado_op', etiqueta: 'Estado', opciones: ['habilitada', 'en mantenimiento', 'cerrada'] },
    { param: 'condicion', etiqueta: 'Condición', opciones: ['óptima', 'regular', 'deteriorada', 'con escalinatas', 'con desnivel', 'cierre total por mantenimiento'] },
  ],
  nombreFila: (f) => `la vía ${f['id_via']} (si tiene uso se cierra en lugar de borrarse)`,
};

// ------------------------------------------------------------------ Paradas de transporte (RF-07)
export const PARADAS: Entidad = {
  clave: 'paradas', titulo: 'Paradas de transporte', url: '/api/paradas', pk: 'cod_parada', ordenInicial: 'cod_parada',
  textoNuevo: 'Nueva parada',
  ayuda: 'Estaciones de metro, paradas de autobús, embarcaderos y teleféricos.',
  columnas: [
    { campo: 'cod_parada', titulo: 'Código' },
    { campo: 'nombre_descrip', titulo: 'Parada' },
    { campo: 'modalidad', titulo: 'Modalidad' },
    { campo: 'tarifa', titulo: 'Tarifa', tipo: 'moneda' },
    { campo: 'nivel_adecuacion', titulo: 'Adecuación', tipo: 'estado' },
    { campo: 'estado_operativo', titulo: 'Estado', tipo: 'estado' },
    { campo: 'nombre_estado', titulo: 'Estado (región)' },
    { campo: 'nombre_municipio', titulo: 'Municipio' },
    { campo: 'condicion_via', titulo: 'Condición de la vía' },
  ],
  campos: [
    { campo: 'cod_parada', etiqueta: 'Código oficial', tipo: 'texto', requerido: true, soloCrear: true },
    { campo: 'nombre_descrip', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    { campo: 'modalidad', etiqueta: 'Modalidad', tipo: 'select', requerido: true, opciones: ['metro', 'autobús', 'embarcadero', 'teleférico'] },
    { campo: 'tarifa', etiqueta: 'Tarifa', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'nivel_adecuacion', etiqueta: 'Adecuación para discapacidad', tipo: 'select', requerido: true, opciones: ['total', 'parcial', 'ninguna'] },
    { campo: 'id_via', etiqueta: 'Vía asociada', tipo: 'select', requerido: true, fuente: '/api/opciones/vias' },
    { campo: 'territorio', etiqueta: 'Ubicación territorial', tipo: 'territorio', requerido: true,
      territorio: { estado: 'id_estado', municipio: 'nombre_municipio' } },
    ...UBICACION,
    { campo: 'hora_apertura', etiqueta: 'Hora de apertura', tipo: 'hora', requerido: true },
    { campo: 'hora_cierre', etiqueta: 'Hora de cierre', tipo: 'hora', requerido: true },
    { campo: 'estado_operativo', etiqueta: 'Estado operativo', tipo: 'select', opciones: ['activa', 'en mantenimiento', 'fuera de servicio'], porDefecto: 'activa' },
    { campo: 'frecuencia_min', etiqueta: 'Frecuencia de paso (min)', tipo: 'numero', requerido: true, paso: '1' },
    { campo: 'aforo_max', etiqueta: 'Aforo máximo', tipo: 'numero', requerido: true, paso: '1' },
    { campo: 'tiene_techo', etiqueta: 'Tiene techo', tipo: 'bool' },
    { campo: 'tiene_iluminacion', etiqueta: 'Iluminación nocturna', tipo: 'bool' },
    { campo: 'tiene_taquilla', etiqueta: 'Taquilla', tipo: 'bool' },
    { campo: 'tiene_vigilancia', etiqueta: 'Vigilancia', tipo: 'bool' },
    { campo: 'tiene_estacionamiento', etiqueta: 'Estacionamiento', tipo: 'bool' },
    { campo: 'hitos', etiqueta: 'Hitos cercanos', tipo: 'multi', fuente: '/api/opciones/hitos' },
  ],
  crear: F, editar: F, borrar: F,
  filtros: [
    { param: 'modalidad', etiqueta: 'Modalidad', opciones: ['metro', 'autobús', 'embarcadero', 'teleférico'] },
    { param: 'estado_operativo', etiqueta: 'Estado', opciones: ['activa', 'en mantenimiento', 'fuera de servicio'] },
    { param: 'nivel_adecuacion', etiqueta: 'Adecuación', opciones: ['total', 'parcial', 'ninguna'] },
  ],
  nombreFila: (f) => `la parada «${f['nombre_descrip']}»`,
};

// ------------------------------------------------------------------ Servicios de comercios (RF-11)
export const SERVICIOS: Entidad = {
  clave: 'servicios', titulo: 'Servicios', url: '/api/servicios', pk: 'id_servicio', ordenInicial: 'codigo',
  textoNuevo: 'Nuevo servicio',
  ayuda: 'Restaurantes, alquiler de equipos, sanitarios, artesanía y otros servicios de los comercios aliados. Cada comercio administra los suyos.',
  columnas: [
    { campo: 'codigo', titulo: 'Código' },
    { campo: 'tipologia', titulo: 'Tipo' },
    { campo: 'descripcion', titulo: 'Descripción' },
    { campo: 'razon_social', titulo: 'Comercio' },
    { campo: 'precio', titulo: 'Precio', tipo: 'moneda' },
    { campo: 'disponible', titulo: 'Disponible', tipo: 'booleano' },
    { campo: 'n_rutas', titulo: 'Rutas', tipo: 'numero' },
  ],
  campos: [
    { campo: 'id_comercio', etiqueta: 'Comercio', tipo: 'select', requerido: true, fuente: '/api/opciones/comercios', soloCrear: true, soloPerfiles: ['admin'] },
    { campo: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true },
    { campo: 'tipologia', etiqueta: 'Tipo de servicio', tipo: 'texto', requerido: true, ayuda: 'Ej.: restaurante, alquiler de equipos, sanitarios' },
    { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    { campo: 'ubicacion', etiqueta: 'Ubicación (dirección)', tipo: 'texto' },
    { campo: 'precio', etiqueta: 'Precio', tipo: 'numero', paso: 'any' },
    { campo: 'disponible', etiqueta: 'Disponible', tipo: 'bool', porDefecto: true },
    { campo: 'rutas', etiqueta: 'Rutas donde se ofrece', tipo: 'multi', fuente: '/api/opciones/rutas' },
  ],
  crear: ['comercio', 'admin'], editar: ['comercio', 'admin'], borrar: ['comercio', 'admin'],
  filtros: [],
  nombreFila: (f) => `el servicio ${f['codigo']}`,
};

// ------------------------------------------------------------------ Experiencias promocionales
export const EXPERIENCIAS: Entidad = {
  clave: 'experiencias', titulo: 'Experiencias promocionales', url: '/api/experiencias', pk: 'id_experiencia', ordenInicial: 'fecha_vencimiento',
  textoNuevo: 'Nueva experiencia',
  ayuda: 'Paquetes de visitas con descuento creados por comercios y guías sobre una ruta.',
  columnas: [
    { campo: 'titulo', titulo: 'Título' },
    { campo: 'nombre_ruta', titulo: 'Ruta' },
    { campo: 'razon_social', titulo: 'Comercio' },
    { campo: 'precio_total', titulo: 'Precio', tipo: 'moneda' },
    { campo: 'descuento', titulo: 'Descuento', tipo: 'porcentaje' },
    { campo: 'cupo_maximo', titulo: 'Cupo máx.', tipo: 'numero' },
    { campo: 'fecha_activacion', titulo: 'Activa desde', tipo: 'fecha' },
    { campo: 'fecha_vencimiento', titulo: 'Vence', tipo: 'fecha' },
    { campo: 'cod_promocional', titulo: 'Código' },
  ],
  campos: [
    { campo: 'id_comercio', etiqueta: 'Comercio', tipo: 'select', requerido: true, fuente: '/api/opciones/comercios', soloCrear: true, soloPerfiles: ['admin'] },
    { campo: 'titulo', etiqueta: 'Título', tipo: 'texto', requerido: true },
    { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'area', requerido: true },
    { campo: 'id_ruta', etiqueta: 'Ruta', tipo: 'select', requerido: true, fuente: '/api/opciones/rutas' },
    { campo: 'id_guia', etiqueta: 'Guía que la dirige', tipo: 'select', requerido: true, fuente: '/api/opciones/guias' },
    { campo: 'precio_total', etiqueta: 'Precio total', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'descuento', etiqueta: 'Descuento (%)', tipo: 'numero', requerido: true, paso: 'any', porDefecto: 0 },
    { campo: 'cupo_minimo', etiqueta: 'Cupo mínimo', tipo: 'numero', requerido: true, paso: '1', porDefecto: 1 },
    { campo: 'cupo_maximo', etiqueta: 'Cupo máximo', tipo: 'numero', requerido: true, paso: '1' },
    { campo: 'fecha_activacion', etiqueta: 'Fecha de activación', tipo: 'fecha', requerido: true },
    { campo: 'fecha_vencimiento', etiqueta: 'Fecha de vencimiento', tipo: 'fecha', requerido: true, ayuda: 'Debe ser posterior a la activación.' },
    { campo: 'cod_promocional', etiqueta: 'Código promocional (opcional)', tipo: 'texto' },
    { campo: 'hitos', etiqueta: 'Hitos incluidos', tipo: 'multi', fuente: '/api/opciones/hitos', ayuda: 'Incluye al menos un hito o un servicio.' },
    { campo: 'servicios', etiqueta: 'Servicios incluidos', tipo: 'multi', fuente: '/api/opciones/servicios' },
  ],
  crear: ['comercio', 'admin'], editar: ['comercio', 'admin'], borrar: ['comercio', 'admin'],
  nombreFila: (f) => `la experiencia «${f['titulo']}»`,
};

// ------------------------------------------------------------------ Recursos tridimensionales (RF-05)
export const RECURSOS: Entidad = {
  clave: 'recursos', titulo: 'Recursos tridimensionales', url: '/api/recursos', pk: 'id_recurso', ordenInicial: 'nombre_arch',
  textoNuevo: 'Nuevo recurso',
  ayuda: 'Archivos 3D que la realidad aumentada proyecta sobre los hitos.',
  columnas: [
    { campo: 'id_recurso', titulo: 'Id', tipo: 'numero' },
    { campo: 'nombre_arch', titulo: 'Archivo' },
    { campo: 'tipo_formato', titulo: 'Formato' },
    { campo: 'tamano_bytes', titulo: 'Tamaño (bytes)', tipo: 'numero' },
  ],
  campos: [
    { campo: 'nombre_arch', etiqueta: 'Nombre del archivo', tipo: 'texto', requerido: true },
    { campo: 'tipo_formato', etiqueta: 'Formato', tipo: 'select', requerido: true, opciones: ['glb', 'gltf', 'obj', 'fbx', 'usdz'] },
    { campo: 'tamano_bytes', etiqueta: 'Tamaño (bytes)', tipo: 'numero', requerido: true, paso: '1' },
  ],
  crear: F, editar: F, borrar: F,
  filtros: [{ param: 'tipo_formato', etiqueta: 'Formato', opciones: ['glb', 'gltf', 'obj', 'fbx', 'usdz'] }],
  nombreFila: (f) => `el recurso ${f['nombre_arch']} (solo se puede eliminar si ningún anclaje lo usa)`,
};

// ------------------------------------------------------------------ Puntos de anclaje de RA (RF-04)
export const ANCLAJES: Entidad = {
  clave: 'anclajes', titulo: 'Puntos de anclaje de realidad aumentada', url: '/api/anclajes', pk: 'id_anclaje', ordenInicial: 'hito',
  textoNuevo: 'Nuevo anclaje',
  columnas: [
    { campo: 'hito', titulo: 'Hito' },
    { campo: 'recurso', titulo: 'Recurso 3D' },
    { campo: 'radio_activacion_m', titulo: 'Radio (m)', tipo: 'decimal' },
    { campo: 'escala', titulo: 'Escala', tipo: 'decimal' },
    { campo: 'azimut', titulo: 'Azimut', tipo: 'decimal' },
    { campo: 'inclinacion', titulo: 'Inclinación', tipo: 'decimal' },
    { campo: 'rotacion', titulo: 'Rotación', tipo: 'decimal' },
  ],
  campos: [
    { campo: 'id_hito', etiqueta: 'Hito', tipo: 'select', requerido: true, fuente: '/api/opciones/hitos' },
    { campo: 'id_recurso', etiqueta: 'Recurso 3D', tipo: 'select', requerido: true, fuente: '/api/opciones/recursos' },
    ...UBICACION,
    { campo: 'altitud_suelo', etiqueta: 'Altitud sobre el suelo (m)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'azimut', etiqueta: 'Azimut (0 a 360)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'inclinacion', etiqueta: 'Inclinación (-90 a 90)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'rotacion', etiqueta: 'Rotación (0 a 360)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'radio_activacion_m', etiqueta: 'Radio de activación (m)', tipo: 'numero', requerido: true, paso: 'any' },
    { campo: 'escala', etiqueta: 'Escala', tipo: 'numero', requerido: true, paso: 'any' },
  ],
  crear: F, editar: F, borrar: F,
  filtros: [{ param: 'id_hito', etiqueta: 'Hito', fuente: '/api/opciones/hitos' }],
  nombreFila: (f) => `el anclaje de «${f['hito']}»`,
};

// ------------------------------------------------------------------ Actividades culturales
export const ACTIVIDADES: Entidad = {
  clave: 'actividades', titulo: 'Actividades culturales', url: '/api/actividades', pk: 'id_actividad', ordenInicial: 'fecha_hora_inicio',
  textoNuevo: 'Nueva actividad',
  ayuda: 'Eventos y cronogramas programados en los hitos.',
  columnas: [
    { campo: 'nombre', titulo: 'Actividad' },
    { campo: 'hito', titulo: 'Hito' },
    { campo: 'descripcion', titulo: 'Descripción' },
    { campo: 'fecha_hora_inicio', titulo: 'Inicio', tipo: 'fechahora' },
    { campo: 'fecha_hora_fin', titulo: 'Fin', tipo: 'fechahora' },
  ],
  campos: [
    { campo: 'id_hito', etiqueta: 'Hito', tipo: 'select', requerido: true, fuente: '/api/opciones/hitos' },
    { campo: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
    { campo: 'fecha_hora_inicio', etiqueta: 'Inicio', tipo: 'fechahora', requerido: true },
    { campo: 'fecha_hora_fin', etiqueta: 'Fin', tipo: 'fechahora', requerido: true, ayuda: 'Debe ser posterior al inicio.' },
  ],
  crear: F, editar: F, borrar: F,
  nombreFila: (f) => `la actividad «${f['nombre']}»`,
};

// ------------------------------------------------------------------ Incidencias (RF-12, VA-08)
export const INCIDENCIAS: Entidad = {
  clave: 'incidencias', titulo: 'Incidencias', url: '/api/incidencias', pk: 'num_reporte', ordenInicial: 'fecha_hora_deteccion', direccion: 'desc',
  textoNuevo: 'Reportar incidencia',
  ayuda: 'Cualquier usuario puede reportar un problema en un hito o en una vía. Un reporte de visitante o guía queda "preliminar" hasta que una institución lo verifica y, al final, lo cierra.',
  columnas: [
    { campo: 'num_reporte', titulo: 'Nº', tipo: 'numero' },
    { campo: 'tipo_incidencia', titulo: 'Tipo' },
    { campo: 'tipo_objeto', titulo: 'Afecta a' },
    { campo: 'objeto', titulo: 'Hito o vía' },
    { campo: 'nivel', titulo: 'Severidad', tipo: 'estado' },
    { campo: 'estado_reporte', titulo: 'Estado', tipo: 'estado' },
    { campo: 'fecha_hora_deteccion', titulo: 'Detectada', tipo: 'fechahora' },
    { campo: 'fecha_estimada_resolucion', titulo: 'Resolución estimada', tipo: 'fechahora' },
    { campo: 'fecha_prorroga', titulo: 'Prórroga', tipo: 'fechahora' },
  ],
  campos: [
    { campo: 'tipo_incidencia', etiqueta: 'Tipo de incidencia', tipo: 'texto', requerido: true, ayuda: 'Ej.: derrumbe, restauración, falla de suministro' },
    { campo: 'nivel', etiqueta: 'Severidad', tipo: 'select', requerido: true, opciones: NIVELES },
    { campo: 'narrativa', etiqueta: 'Descripción del problema', tipo: 'area', requerido: true },
    { campo: 'fecha_estimada_resolucion', etiqueta: 'Fecha estimada de resolución', tipo: 'fechahora', requerido: true },
    { campo: 'objeto_tipo', etiqueta: 'Afecta a', tipo: 'select', requerido: true, opciones: ['hito', 'via'], soloCrear: true },
    { campo: 'hito_id', etiqueta: 'Hito afectado', tipo: 'select', requerido: true, fuente: '/api/opciones/hitos', soloCrear: true, visibleSi: (v) => v['objeto_tipo'] === 'hito' },
    { campo: 'via_id', etiqueta: 'Vía afectada', tipo: 'select', requerido: true, fuente: '/api/opciones/vias', soloCrear: true, visibleSi: (v) => v['objeto_tipo'] === 'via' },
  ],
  transformar: (v) => ({ ...v, objeto_id: v['objeto_tipo'] === 'hito' ? v['hito_id'] : v['via_id'] }),
  crear: ['visitante', 'guia', 'comercio', 'funcionario'], editar: ['funcionario'],
  filtros: [
    { param: 'estado_reporte', etiqueta: 'Estado', opciones: ['preliminar', 'activo', 'resuelto'] },
    { param: 'nivel', etiqueta: 'Severidad', opciones: NIVELES },
    { param: 'tipo_objeto', etiqueta: 'Afecta a', opciones: ['hito', 'vía'] },
  ],
  acciones: [
    { etiqueta: 'Verificar', metodo: 'POST', perfiles: ['funcionario'], visible: (f) => f['estado_reporte'] === 'preliminar',
      ruta: (f) => `/api/incidencias/${f['num_reporte']}/verificar`, titulo: 'Verificar incidencia',
      campos: [{ campo: 'nivel', etiqueta: 'Ratificar severidad (opcional)', tipo: 'select', opciones: NIVELES }] },
    { etiqueta: 'Prórroga', metodo: 'POST', perfiles: ['funcionario'], visible: (f) => f['estado_reporte'] !== 'resuelto',
      ruta: (f) => `/api/incidencias/${f['num_reporte']}/prorroga`, titulo: 'Registrar prórroga',
      campos: [
        { campo: 'fecha_prorroga', etiqueta: 'Nueva fecha estimada', tipo: 'fechahora', requerido: true },
        { campo: 'justificacion', etiqueta: 'Justificación', tipo: 'area', requerido: true },
      ] },
    { etiqueta: 'Cerrar', metodo: 'POST', perfiles: ['funcionario'], visible: (f) => f['estado_reporte'] !== 'resuelto',
      ruta: (f) => `/api/incidencias/${f['num_reporte']}/cerrar`, confirmar: 'Cerrar formalmente esta incidencia? Ya no podrá modificarse.' },
  ],
};

// ------------------------------------------------------------------ Visitas a hitos (registro de paso)
export const VISITAS: Entidad = {
  clave: 'visitas', titulo: 'Mis visitas', url: '/api/visitas', pk: 'id_visita', ordenInicial: 'fecha_hora_paso', direccion: 'desc',
  textoNuevo: 'Registrar visita',
  ayuda: 'Registra tu paso por un hito. Solo puedes evaluar los hitos que has visitado.',
  columnas: [
    { campo: 'hito', titulo: 'Hito' },
    { campo: 'fecha_hora_paso', titulo: 'Fecha y hora', tipo: 'fechahora' },
    { campo: 'verificada', titulo: 'Verificada', tipo: 'booleano' },
  ],
  campos: [{ campo: 'id_hito', etiqueta: 'Hito que visitaste', tipo: 'select', requerido: true, fuente: '/api/opciones/hitos' }],
  crear: ['visitante'],
};

// ------------------------------------------------------------------ Recorridos realizados
export const RECORRIDOS: Entidad = {
  clave: 'recorridos', titulo: 'Mis recorridos', url: '/api/recorridos', pk: 'id_recorrido', ordenInicial: 'fecha_hora_inicio', direccion: 'desc',
  textoNuevo: 'Iniciar recorrido',
  ayuda: 'Inicia un recorrido de una ruta y finalízalo al terminar: así podrás evaluar la ruta.',
  columnas: [
    { campo: 'ruta', titulo: 'Ruta' },
    { campo: 'fecha_hora_inicio', titulo: 'Inicio', tipo: 'fechahora' },
    { campo: 'fecha_hora_fin', titulo: 'Fin', tipo: 'fechahora' },
    { campo: 'estado_recorrido', titulo: 'Estado' },
    { campo: 'verificado', titulo: 'Verificado', tipo: 'booleano' },
  ],
  campos: [{ campo: 'id_ruta', etiqueta: 'Ruta', tipo: 'select', requerido: true, fuente: '/api/opciones/rutas' }],
  crear: ['visitante'],
  filtros: [{ param: 'estado_recorrido', etiqueta: 'Estado', opciones: ['en curso', 'completado', 'cancelado'] }],
  acciones: [
    { etiqueta: 'Finalizar', metodo: 'POST', visible: (f) => f['estado_recorrido'] === 'en curso',
      ruta: (f) => `/api/recorridos/${f['id_recorrido']}/finalizar`, confirmar: 'Marcar este recorrido como completado?' },
    { etiqueta: 'Cancelar', metodo: 'POST', peligro: true, visible: (f) => f['estado_recorrido'] === 'en curso',
      ruta: (f) => `/api/recorridos/${f['id_recorrido']}/cancelar`, confirmar: 'Cancelar este recorrido?' },
  ],
};

// ------------------------------------------------------------------ Evaluaciones de hitos y rutas
export const EVALUACIONES: Entidad = {
  clave: 'evaluaciones', titulo: 'Mis evaluaciones', url: '/api/evaluaciones', pk: 'id_evaluacion', ordenInicial: 'fecha_emision', direccion: 'desc',
  textoNuevo: 'Nueva evaluación',
  ayuda: 'Solo puedes evaluar un hito que visitaste o una ruta que completaste.',
  columnas: [
    { campo: 'tipo_evaluacion', titulo: 'Qué evaluaste' },
    { campo: 'objeto', titulo: 'Hito o ruta' },
    { campo: 'calificacion', titulo: 'Calificación', tipo: 'numero' },
    { campo: 'indice_seguridad', titulo: 'Seguridad', tipo: 'numero' },
    { campo: 'opinion', titulo: 'Opinión' },
    { campo: 'fecha_emision', titulo: 'Fecha', tipo: 'fechahora' },
  ],
  campos: [
    { campo: 'tipo_evaluacion', etiqueta: 'Qué evalúas', tipo: 'select', requerido: true, opciones: ['hito', 'ruta'], soloCrear: true },
    { campo: 'id_visita', etiqueta: 'Visita', tipo: 'select', requerido: true, fuente: '/api/opciones/mis-visitas', soloCrear: true,
      visibleSi: (v) => v['tipo_evaluacion'] === 'hito', ayuda: 'Si no aparece ninguna, registra primero una visita.' },
    { campo: 'id_recorrido', etiqueta: 'Recorrido completado', tipo: 'select', requerido: true, fuente: '/api/opciones/mis-recorridos', soloCrear: true,
      visibleSi: (v) => v['tipo_evaluacion'] === 'ruta', ayuda: 'Solo aparecen los recorridos que ya finalizaste.' },
    { campo: 'calificacion', etiqueta: 'Calificación (1 a 5)', tipo: 'select', requerido: true, opciones: UNO_A_CINCO },
    { campo: 'indice_seguridad', etiqueta: 'Seguridad percibida (1 a 5)', tipo: 'select', requerido: true, opciones: UNO_A_CINCO },
    { campo: 'opinion', etiqueta: 'Tu opinión', tipo: 'area' },
  ],
  crear: ['visitante'], editar: ['visitante'], borrar: ['visitante'],
  nombreFila: (f) => `tu evaluación de «${f['objeto']}»`,
};

// ------------------------------------------------------------------ Credenciales digitales (RF-14, RF-15)
export const CREDENCIALES: Entidad = {
  clave: 'credenciales', titulo: 'Credenciales digitales', url: '/api/credenciales', pk: 'codigo_verificacion', ordenInicial: 'fecha_hora_programada', direccion: 'desc',
  textoNuevo: 'Comprar credencial',
  ayuda: 'Pases de acceso a hitos o servicios. El visitante los compra o cancela; el comercio o guía que los valida los canjea (una sola vez, el día programado y dentro del horario).',
  verificador: '/api/credenciales/verificar',
  columnas: [
    { campo: 'codigo_verificacion', titulo: 'Código' },
    { campo: 'tipo_objeto', titulo: 'Tipo' },
    { campo: 'objeto', titulo: 'Hito o servicio' },
    { campo: 'fecha_hora_programada', titulo: 'Programada', tipo: 'fechahora' },
    { campo: 'cantidad_beneficiarios', titulo: 'Personas', tipo: 'numero' },
    { campo: 'monto_abonado', titulo: 'Monto', tipo: 'moneda' },
    { campo: 'estado_credencial', titulo: 'Estado', tipo: 'estado' },
    { campo: 'fecha_hora_canje', titulo: 'Canjeada', tipo: 'fechahora' },
  ],
  campos: [
    { campo: 'tipo_objeto', etiqueta: 'Es para', tipo: 'select', requerido: true, opciones: ['hito', 'servicio'] },
    { campo: 'id_hito', etiqueta: 'Hito', tipo: 'select', requerido: true, fuente: '/api/opciones/hitos', visibleSi: (v) => v['tipo_objeto'] === 'hito' },
    { campo: 'id_validador', etiqueta: 'Quién validará la entrada', tipo: 'select', requerido: true, fuente: '/api/opciones/validadores', visibleSi: (v) => v['tipo_objeto'] === 'hito' },
    { campo: 'id_servicio', etiqueta: 'Servicio', tipo: 'select', requerido: true, fuente: '/api/opciones/servicios', visibleSi: (v) => v['tipo_objeto'] === 'servicio' },
    { campo: 'fecha_hora_programada', etiqueta: 'Fecha y hora de la visita', tipo: 'fechahora', requerido: true },
    { campo: 'cantidad_beneficiarios', etiqueta: 'Cantidad de personas', tipo: 'numero', requerido: true, paso: '1', porDefecto: 1 },
    { campo: 'monto_abonado', etiqueta: 'Monto abonado (opcional)', tipo: 'numero', paso: 'any', ayuda: 'Si lo dejas vacío se calcula con el precio del servicio.' },
  ],
  crear: ['visitante'],
  filtros: [{ param: 'estado_credencial', etiqueta: 'Estado', opciones: ['emitido', 'canjeado', 'cancelado', 'vencido'] }],
  acciones: [
    { etiqueta: 'Cancelar', metodo: 'POST', perfiles: ['visitante'], peligro: true, visible: (f) => f['estado_credencial'] === 'emitido',
      ruta: (f) => `/api/credenciales/${encodeURIComponent(f['codigo_verificacion'])}/cancelar`, confirmar: 'Cancelar esta credencial?' },
    { etiqueta: 'Canjear', metodo: 'POST', perfiles: ['comercio', 'guia'], visible: (f) => f['estado_credencial'] === 'emitido',
      ruta: (f) => `/api/credenciales/${encodeURIComponent(f['codigo_verificacion'])}/canjear`, titulo: 'Canjear credencial',
      campos: [{ campo: 'fecha_hora_canje', etiqueta: 'Fecha y hora del canje (vacío = ahora)', tipo: 'fechahora',
        ayuda: 'Debe ser el día programado y dentro del horario del hito o del comercio.' }] },
  ],
};

// ------------------------------------------------------------------ Registro de entidades y menu
export const ENTIDADES: Record<string, Entidad> = {
  vias: VIAS, paradas: PARADAS, servicios: SERVICIOS, experiencias: EXPERIENCIAS, recursos: RECURSOS, anclajes: ANCLAJES,
  actividades: ACTIVIDADES, incidencias: INCIDENCIAS, visitas: VISITAS, recorridos: RECORRIDOS, evaluaciones: EVALUACIONES,
  credenciales: CREDENCIALES,
};

export interface ItemNav { ruta: string; etiqueta: string; perfiles: string[] }

export const NAV: ItemNav[] = [
  { ruta: '/hitos', etiqueta: 'Hitos', perfiles: TODOS },
  { ruta: '/rutas', etiqueta: 'Rutas', perfiles: TODOS },
  { ruta: '/gestion/vias', etiqueta: 'Vías', perfiles: F },
  { ruta: '/gestion/paradas', etiqueta: 'Paradas', perfiles: F },
  { ruta: '/gestion/recursos', etiqueta: 'Recursos 3D', perfiles: F },
  { ruta: '/gestion/anclajes', etiqueta: 'Anclajes RA', perfiles: F },
  { ruta: '/gestion/actividades', etiqueta: 'Actividades', perfiles: F },
  { ruta: '/gestion/servicios', etiqueta: 'Servicios', perfiles: ['visitante', 'comercio', 'admin'] },
  { ruta: '/gestion/experiencias', etiqueta: 'Experiencias', perfiles: ['visitante', 'comercio', 'admin'] },
  { ruta: '/gestion/visitas', etiqueta: 'Mis visitas', perfiles: ['visitante'] },
  { ruta: '/gestion/recorridos', etiqueta: 'Mis recorridos', perfiles: ['visitante'] },
  { ruta: '/gestion/evaluaciones', etiqueta: 'Mis evaluaciones', perfiles: ['visitante'] },
  { ruta: '/gestion/credenciales', etiqueta: 'Credenciales', perfiles: TODOS },
  { ruta: '/gestion/incidencias', etiqueta: 'Incidencias', perfiles: TODOS },
  { ruta: '/territorio', etiqueta: 'Territorio', perfiles: F },
  { ruta: '/reportes', etiqueta: 'Reportes', perfiles: ['visitante', 'comercio', 'funcionario', 'admin'] },
];

// Que perfiles pueden abrir cada pantalla de /gestion/:clave (se toma del menu)
export function perfilesDe(clave: string): string[] {
  return NAV.find((n) => n.ruta === `/gestion/${clave}`)?.perfiles ?? [];
}
