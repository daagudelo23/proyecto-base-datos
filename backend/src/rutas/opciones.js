// Listas de opciones para los menus desplegables de los formularios: devuelven [{ valor, etiqueta }].
// Se consultan con el rol del usuario, asi que solo ve lo que su rol puede leer.
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { entero } from '../listado.js';

export const rutasOpciones = express.Router();

const SIMPLES = {
  estados: 'SELECT id_estado AS valor, nombre_estado AS etiqueta FROM estado ORDER BY 2',
  categorias: 'SELECT id_cat AS valor, nombre AS etiqueta FROM categoria ORDER BY 2',
  modalidades: 'SELECT id_modalidad AS valor, nombre AS etiqueta FROM modalidad_desplazamiento ORDER BY 2',
  vias: `SELECT id_via AS valor, 'Vía ' || id_via || ' · ' || tipo_via || ' (' || condicion || ', ' || longitud_mts || ' m)' AS etiqueta
           FROM via ORDER BY id_via`,
  hitos: `SELECT h.id_hito AS valor, h.nombre || ' (' || es.nombre_estado || ')' AS etiqueta
            FROM hito h JOIN estado es ON es.id_estado = h.id_estado ORDER BY h.nombre`,
  paradas: `SELECT cod_parada AS valor, nombre_descrip || ' [' || cod_parada || ']' AS etiqueta FROM parada_transporte ORDER BY nombre_descrip`,
  rutas: `SELECT id_ruta AS valor, nombre_ruta AS etiqueta FROM ruta ORDER BY nombre_ruta`,
  recursos: `SELECT id_recurso AS valor, nombre_arch || ' (' || tipo_formato || ')' AS etiqueta FROM recurso_tridimensional ORDER BY nombre_arch`,
  servicios: `SELECT s.id_servicio AS valor, s.tipologia || ' · ' || s.codigo || ' — ' || c.razon_social AS etiqueta
                FROM servicio s JOIN comercio c ON c.id_usuario = s.id_comercio ORDER BY s.tipologia, s.codigo`,
  comercios: `SELECT id_usuario AS valor, razon_social AS etiqueta FROM comercio ORDER BY razon_social`,
  guias: `SELECT id_usuario AS valor, 'Guía ' || nrtn || ' / ' || licencia || ' (' || zona || ')' AS etiqueta FROM guia ORDER BY nrtn`,
  // Quien puede validar (canjear) una credencial: un comercio o un guia
  validadores: `SELECT id_usuario AS valor, razon_social AS etiqueta FROM comercio
                UNION ALL
                SELECT id_usuario, 'Guía ' || nrtn || ' / ' || licencia FROM guia
                ORDER BY 2`,
  'mis-visitas': `SELECT v.id_visita AS valor, h.nombre || ' · ' || to_char(v.fecha_hora_paso, 'DD/MM/YYYY HH24:MI') AS etiqueta
                    FROM visita_hito v JOIN hito h ON h.id_hito = v.id_hito
                   WHERE v.id_visitante = usuario_actual() ORDER BY v.fecha_hora_paso DESC`,
  'mis-recorridos': `SELECT rr.id_recorrido AS valor, r.nombre_ruta || ' · ' || to_char(rr.fecha_hora_inicio, 'DD/MM/YYYY') AS etiqueta
                       FROM recorrido_realizado rr JOIN ruta r ON r.id_ruta = rr.id_ruta
                      WHERE rr.id_visitante = usuario_actual() AND rr.estado_recorrido = 'completado' AND rr.verificado
                      ORDER BY rr.fecha_hora_inicio DESC`,
};

rutasOpciones.get('/municipios', async (req, res, next) => {
  try {
    const id = entero(req.query.id_estado, 'id_estado');
    if (id === undefined) return res.json([]);
    res.json(await conUsuario(req.usuario, async (c) => (await c.query(
      'SELECT nombre_municipio AS valor, nombre_municipio AS etiqueta FROM municipio WHERE id_estado = $1 ORDER BY 2', [id])).rows));
  } catch (e) { next(e); }
});

rutasOpciones.get('/parroquias', async (req, res, next) => {
  try {
    const id = entero(req.query.id_estado, 'id_estado');
    const municipio = req.query.municipio;
    if (id === undefined || !municipio) return res.json([]);
    res.json(await conUsuario(req.usuario, async (c) => (await c.query(
      `SELECT nombre_parroquia AS valor, nombre_parroquia AS etiqueta FROM parroquia
        WHERE id_estado = $1 AND nombre_municipio = $2 ORDER BY 2`, [id, municipio])).rows));
  } catch (e) { next(e); }
});

rutasOpciones.get('/:lista', async (req, res, next) => {
  try {
    const sql = SIMPLES[req.params.lista];
    if (!sql) throw new ErrorHttp(404, 'Lista de opciones desconocida.');
    res.json(await conUsuario(req.usuario, async (c) => (await c.query(sql)).rows));
  } catch (e) { next(e); }
});
