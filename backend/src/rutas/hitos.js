// Hitos turisticos: listado paginado y ficha integral (PN-01).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { listar, entero } from '../listado.js';
import { montarCrud } from '../crud.js';

export const rutasHitos = express.Router();

const COLUMNAS = ['id_hito', 'nombre', 'nombre_estado', 'nombre_municipio', 'categorias', 'estado_operativo',
  'libre_acceso', 'calificacion_promedio', 'n_evaluaciones', 'n_rutas', 'incidencias_activas'];
const ESTADOS_OPERATIVOS = ['disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente'];

// GET /api/hitos?page=1&size=10&q=texto&sort=nombre&dir=asc&id_estado=10&estado_operativo=disponible
rutasHitos.get('/', async (req, res, next) => {
  try {
    const estadoOp = req.query.estado_operativo;
    if (estadoOp && !ESTADOS_OPERATIVOS.includes(estadoOp)) throw new ErrorHttp(400, 'Estado operativo no válido.');
    const resultado = await conUsuario(req.usuario, (c) => listar(c, {
      desde: 'v_hito_ficha',
      columnas: COLUMNAS,
      buscarEn: ['nombre', 'nombre_estado', 'nombre_municipio', 'nombre_parroquia', 'categorias'],
      filtros: [
        { columna: 'id_estado', valor: entero(req.query.id_estado, 'id_estado') },
        { columna: 'estado_operativo', valor: estadoOp },
      ],
      consulta: req.query,
      ordenPorDefecto: 'nombre',
    }));
    res.json(resultado);
  } catch (e) { next(e); }
});

// GET /api/hitos/:id  -> ficha + rutas donde aparece + actividades + anclajes de RA + incidencias
rutasHitos.get('/:id', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    const datos = await conUsuario(req.usuario, async (c) => {
      const ficha = (await c.query('SELECT * FROM v_hito_ficha WHERE id_hito = $1', [id])).rows[0];
      if (!ficha) return null;
      const rutas = (await c.query(
        'SELECT id_ruta, nombre_ruta, tipo_ruta, duracion_min, nivel_dificultad FROM hito_rutas($1)', [id])).rows;
      const actividades = (await c.query(
        `SELECT nombre, descripcion, fecha_hora_inicio, fecha_hora_fin FROM actividad_cultural
          WHERE id_hito = $1 ORDER BY fecha_hora_inicio`, [id])).rows;
      const anclajes = (await c.query(
        `SELECT a.id_anclaje, r.nombre_arch, r.tipo_formato, a.radio_activacion_m, a.escala
           FROM pto_anclaje a JOIN recurso_tridimensional r ON r.id_recurso = a.id_recurso
          WHERE a.id_hito = $1 ORDER BY a.id_anclaje`, [id])).rows;
      const incidencias = (await c.query(
        `SELECT i.num_reporte, i.tipo_incidencia, i.nivel, i.narrativa, i.fecha_estimada_resolucion
           FROM incidencia_hito ih JOIN incidencia i ON i.num_reporte = ih.num_reporte
          WHERE ih.id_hito = $1 AND incidencia_vigente(i.num_reporte) ORDER BY i.fecha_hora_deteccion DESC`, [id])).rows;
      return { ...ficha, rutas, actividades, anclajes, incidencias };
    });
    if (!datos) throw new ErrorHttp(404, 'No existe ese hito.');
    res.json(datos);
  } catch (e) { next(e); }
});

// CRUD de hitos (RF-03): crear, editar y eliminar. Institucion y administrador.
// Crear un hito guarda tambien su ubicacion y sus categorias en la misma transaccion; la regla "todo hito tiene
// al menos una categoria" (RR-11) se comprueba al terminar. Eliminar llama al procedimiento eliminar_hito:
// baja logica si el hito esta en rutas, credenciales o visitas; borrado fisico si no.
montarCrud(rutasHitos, {
  tabla: 'hito', pk: 'id_hito', lista: false, perfiles: ['funcionario', 'admin'],
  campos: {
    nombre: { tipo: 'texto', requerido: true, etiqueta: 'Nombre' },
    id_estado: { tipo: 'entero', requerido: true, etiqueta: 'Estado' },
    nombre_municipio: { tipo: 'texto', requerido: true, etiqueta: 'Municipio' },
    nombre_parroquia: { tipo: 'texto', requerido: true, etiqueta: 'Parroquia' },
    estado_operativo: { tipo: 'texto', etiqueta: 'Estado operativo', opciones: ESTADOS_OPERATIVOS },
    libre_acceso: { tipo: 'bool' },
    hora_apertura: { tipo: 'hora', etiqueta: 'Hora de apertura' },
    hora_cierre: { tipo: 'hora', etiqueta: 'Hora de cierre' },
  },
  ubicacion: { fk: 'id_ubicacion' },
  relaciones: [{ clave: 'categorias', tabla: 'clasifica_hito', fk: 'id_hito', col: 'id_cat' }],
  eliminarSql: 'CALL eliminar_hito($1)',
});
