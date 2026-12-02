// Rutas turisticas: listado paginado y ficha de ruta (PN-02, PN-03, PN-04, PN-06, VA-02).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { listar, entero } from '../listado.js';

export const rutasRutas = express.Router();

const COLUMNAS = ['id_ruta', 'nombre_ruta', 'estado_origen', 'nombre_municipio_origen', 'estado_destino',
  'tipo_ruta', 'duracion_min', 'nivel_dificultad', 'categorias', 'calificacion_promedio',
  'seguridad_promedio', 'n_evaluaciones', 'semaforo'];
const DESDE = `(SELECT r.*, s.semaforo FROM v_ruta_resumen r JOIN v_ruta_semaforo s ON s.id_ruta = r.id_ruta) AS t`;
const NIVELES = ['fácil', 'moderado', 'difícil'];
const TIPOS = ['fija', 'dinamica'];
const SEMAFOROS = ['verde', 'amarillo', 'rojo'];

function enLista(valor, lista, nombre) {
  if (valor && !lista.includes(valor)) throw new ErrorHttp(400, `Valor no válido para ${nombre}.`);
  return valor;
}

// GET /api/rutas?page&size&q&sort&dir&id_estado_origen&nivel&tipo&semaforo
rutasRutas.get('/', async (req, res, next) => {
  try {
    const resultado = await conUsuario(req.usuario, (c) => listar(c, {
      desde: DESDE,
      columnas: COLUMNAS,
      buscarEn: ['nombre_ruta', 'estado_origen', 'nombre_municipio_origen', 'categorias'],
      filtros: [
        { columna: 'id_estado_origen', valor: entero(req.query.id_estado_origen, 'id_estado_origen') },
        { columna: 'nivel_dificultad', valor: enLista(req.query.nivel, NIVELES, 'nivel') },
        { columna: 'tipo_ruta', valor: enLista(req.query.tipo, TIPOS, 'tipo') },
        { columna: 'semaforo', valor: enLista(req.query.semaforo, SEMAFOROS, 'semaforo') },
      ],
      consulta: req.query,
      ordenPorDefecto: 'nombre_ruta',
    }));
    res.json(resultado);
  } catch (e) { next(e); }
});

// GET /api/rutas/:id  -> resumen, itinerario con tiempos, paradas, servicios, valoraciones y experiencias
rutasRutas.get('/:id', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    const datos = await conUsuario(req.usuario, async (c) => {
      const resumen = (await c.query(
        `SELECT r.*, s.semaforo, a.apta_movilidad_reducida
           FROM v_ruta_resumen r JOIN v_ruta_semaforo s ON s.id_ruta = r.id_ruta
           JOIN v_ruta_accesible a ON a.id_ruta = r.id_ruta WHERE r.id_ruta = $1`, [id])).rows[0];
      if (!resumen) return null;
      const itinerario = (await c.query(
        'SELECT nro_orden, tipo_item, nombre, tramo_m, acumulado_m, minutos_acumulados FROM eta_ruta($1)', [id])).rows;
      const paradas = (await c.query('SELECT * FROM paradas_en_ruta($1)', [id])).rows;
      const servicios = (await c.query('SELECT * FROM servicios_en_ruta($1)', [id])).rows;
      const valoraciones = (await c.query(
        `SELECT calificacion, indice_seguridad, opinion, fecha_emision, autor
           FROM v_evaluaciones_ruta WHERE id_ruta = $1 ORDER BY fecha_emision DESC LIMIT 20`, [id])).rows;
      const experiencias = (await c.query('SELECT * FROM experiencias_vigentes($1)', [id])).rows;
      return { ...resumen, itinerario, paradas, servicios, valoraciones, experiencias };
    });
    if (!datos) throw new ErrorHttp(404, 'No existe esa ruta.');
    res.json(datos);
  } catch (e) { next(e); }
});
