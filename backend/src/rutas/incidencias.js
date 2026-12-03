// Incidencias: cualquier usuario reporta; la institucion verifica, ajusta, da prorroga y cierra (VA-08, RF-12).
// El flujo y las reglas (estado preliminar, cierre institucional, vencimiento...) los hacen cumplir los triggers
// de la base de datos (fn_incidencia_reglas, fn_chk_incidencia_objeto...).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { listar, entero } from '../listado.js';
import { ahoraLocal, convertir } from '../crud.js';

export const rutasIncidencias = express.Router();

const DESDE = `(SELECT i.num_reporte, i.tipo_incidencia, i.nivel, i.estado_reporte, i.fecha_hora_deteccion,
                       i.fecha_estimada_resolucion, i.fecha_prorroga, i.justificacion_prorroga, i.narrativa,
                       CASE WHEN ih.num_reporte IS NOT NULL THEN 'hito' ELSE 'vía' END AS tipo_objeto,
                       COALESCE(h.nombre, 'Vía ' || v.id_via || ' (' || v.tipo_via || ')') AS objeto,
                       i.id_usuario_genera
                  FROM incidencia i
                  LEFT JOIN incidencia_hito ih ON ih.num_reporte = i.num_reporte
                  LEFT JOIN hito h ON h.id_hito = ih.id_hito
                  LEFT JOIN incidencia_via iv ON iv.num_reporte = i.num_reporte
                  LEFT JOIN via v ON v.id_via = iv.id_via) AS t`;
const COLUMNAS = ['num_reporte', 'tipo_incidencia', 'tipo_objeto', 'objeto', 'nivel', 'estado_reporte',
  'fecha_hora_deteccion', 'fecha_estimada_resolucion', 'fecha_prorroga'];
const NIVELES = ['bajo', 'medio', 'crítico'];
const ESTADOS = ['preliminar', 'activo', 'resuelto'];

function soloInstitucion(req) {
  if (req.usuario.perfil !== 'funcionario') {
    throw new ErrorHttp(403, 'Solo una institución puede verificar, ajustar o cerrar incidencias.');
  }
}

// GET /api/incidencias?page&size&q&sort&dir&nivel&estado_reporte&tipo_objeto&mias=1
rutasIncidencias.get('/', async (req, res, next) => {
  try {
    const { nivel, estado_reporte: estado, tipo_objeto: tipo } = req.query;
    if (nivel && !NIVELES.includes(nivel)) throw new ErrorHttp(400, 'Severidad no válida.');
    if (estado && !ESTADOS.includes(estado)) throw new ErrorHttp(400, 'Estado no válido.');
    if (tipo && !['hito', 'vía'].includes(tipo)) throw new ErrorHttp(400, 'Tipo no válido.');
    res.json(await conUsuario(req.usuario, (c) => listar(c, {
      desde: DESDE,
      columnas: COLUMNAS,
      buscarEn: ['tipo_incidencia', 'objeto', 'narrativa'],
      filtros: [
        { columna: 'nivel', valor: nivel },
        { columna: 'estado_reporte', valor: estado },
        { columna: 'tipo_objeto', valor: tipo },
        ...(req.query.mias === '1' ? [{ columna: 'id_usuario_genera', valor: req.usuario.id }] : []),
      ],
      consulta: req.query,
      ordenPorDefecto: 'fecha_hora_deteccion',
    })));
  } catch (e) { next(e); }
});

// GET /api/incidencias/:id/edicion
rutasIncidencias.get('/:id/edicion', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    const fila = await conUsuario(req.usuario, async (c) => (await c.query(
      `SELECT num_reporte, tipo_incidencia, nivel, estado_reporte, fecha_hora_deteccion, fecha_estimada_resolucion,
              fecha_prorroga, justificacion_prorroga, narrativa, tipo_objeto, objeto
         FROM ${DESDE} WHERE num_reporte = $1`, [id])).rows[0]);
    if (!fila) throw new ErrorHttp(404, 'No existe esa incidencia.');
    res.json(fila);
  } catch (e) { next(e); }
});

// POST /api/incidencias  (cualquier usuario con cuenta)
rutasIncidencias.post('/', async (req, res, next) => {
  try {
    if (req.usuario.perfil === 'admin') throw new ErrorHttp(403, 'El administrador del sistema no reporta incidencias.');
    const b = req.body || {};
    const tipo = convertir({ tipo: 'texto', etiqueta: 'Tipo de incidencia' }, 'tipo_incidencia', b.tipo_incidencia ?? '');
    if (!tipo) throw new ErrorHttp(400, 'Falta el tipo de incidencia.');
    const nivel = convertir({ tipo: 'texto', etiqueta: 'Severidad', opciones: NIVELES }, 'nivel', b.nivel ?? '');
    const narrativa = convertir({ tipo: 'texto', etiqueta: 'Descripción' }, 'narrativa', b.narrativa ?? '');
    if (!narrativa) throw new ErrorHttp(400, 'Escribe una descripción del problema.');
    const deteccion = b.fecha_hora_deteccion ? convertir({ tipo: 'fechahora', etiqueta: 'Fecha de detección' }, 'fecha_hora_deteccion', b.fecha_hora_deteccion) : ahoraLocal();
    if (!b.fecha_estimada_resolucion) throw new ErrorHttp(400, 'Indica la fecha estimada de resolución.');
    const estimada = convertir({ tipo: 'fechahora', etiqueta: 'Fecha estimada de resolución' }, 'fecha_estimada_resolucion', b.fecha_estimada_resolucion);
    if (!['hito', 'via'].includes(b.objeto_tipo)) throw new ErrorHttp(400, 'Indica si afecta a un hito o a una vía.');
    const objetoId = entero(b.objeto_id, 'objeto_id');
    if (objetoId === undefined) throw new ErrorHttp(400, 'Elige el hito o la vía afectada.');

    const num = await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        `INSERT INTO incidencia (tipo_incidencia, fecha_hora_deteccion, fecha_estimada_resolucion, narrativa, nivel, id_usuario_genera)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING num_reporte`,
        [tipo, deteccion, estimada, narrativa, nivel, req.usuario.id]);
      const n = r.rows[0].num_reporte;
      if (b.objeto_tipo === 'hito') await c.query('INSERT INTO incidencia_hito (num_reporte, id_hito) VALUES ($1, $2)', [n, objetoId]);
      else await c.query('INSERT INTO incidencia_via (num_reporte, id_via) VALUES ($1, $2)', [n, objetoId]);
      return n;
    });
    res.status(201).json({ ok: true, id: num, mensaje: 'Incidencia reportada. Queda como preliminar hasta que una institución la verifique.' });
  } catch (e) { next(e); }
});

// PUT /api/incidencias/:id  (institucion: ajusta severidad, descripcion y fecha estimada)
rutasIncidencias.put('/:id', async (req, res, next) => {
  try {
    soloInstitucion(req);
    const id = entero(req.params.id, 'id');
    const b = req.body || {};
    const sets = [];
    const vals = [];
    if (b.nivel !== undefined) { sets.push('nivel'); vals.push(convertir({ tipo: 'texto', etiqueta: 'Severidad', opciones: NIVELES }, 'nivel', b.nivel)); }
    if (b.narrativa !== undefined) { sets.push('narrativa'); vals.push(convertir({ tipo: 'texto', etiqueta: 'Descripción' }, 'narrativa', b.narrativa)); }
    if (b.tipo_incidencia !== undefined) { sets.push('tipo_incidencia'); vals.push(convertir({ tipo: 'texto', etiqueta: 'Tipo' }, 'tipo_incidencia', b.tipo_incidencia)); }
    if (b.fecha_estimada_resolucion) { sets.push('fecha_estimada_resolucion'); vals.push(convertir({ tipo: 'fechahora', etiqueta: 'Fecha estimada' }, 'fecha_estimada_resolucion', b.fecha_estimada_resolucion)); }
    if (!sets.length) throw new ErrorHttp(400, 'No hay cambios que guardar.');
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(`UPDATE incidencia SET ${sets.map((s, i) => `${s} = $${i + 1}`).join(', ')} WHERE num_reporte = $${sets.length + 1}`, [...vals, id]);
      if (!r.rowCount) throw new ErrorHttp(404, 'No existe esa incidencia.');
    });
    res.json({ ok: true, mensaje: 'Cambios guardados.' });
  } catch (e) { next(e); }
});

// POST /api/incidencias/:id/verificar  { nivel? }  -> preliminar -> activo (confirma la veracidad y ratifica la severidad)
rutasIncidencias.post('/:id/verificar', async (req, res, next) => {
  try {
    soloInstitucion(req);
    const id = entero(req.params.id, 'id');
    const nivel = req.body?.nivel ? convertir({ tipo: 'texto', etiqueta: 'Severidad', opciones: NIVELES }, 'nivel', req.body.nivel) : null;
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        `UPDATE incidencia SET estado_reporte = 'activo', id_inst_verifica = $2, nivel = COALESCE($3, nivel)
          WHERE num_reporte = $1 AND estado_reporte = 'preliminar'`, [id, req.usuario.id, nivel]);
      if (!r.rowCount) throw new ErrorHttp(409, 'Solo se puede verificar una incidencia en estado preliminar.');
    });
    res.json({ ok: true, mensaje: 'Incidencia verificada: ahora está activa.' });
  } catch (e) { next(e); }
});

// POST /api/incidencias/:id/prorroga  { fecha_prorroga, justificacion }
rutasIncidencias.post('/:id/prorroga', async (req, res, next) => {
  try {
    soloInstitucion(req);
    const id = entero(req.params.id, 'id');
    const fecha = convertir({ tipo: 'fechahora', etiqueta: 'Nueva fecha' }, 'fecha_prorroga', req.body?.fecha_prorroga ?? '');
    const just = convertir({ tipo: 'texto', etiqueta: 'Justificación' }, 'justificacion', req.body?.justificacion ?? '');
    if (!just) throw new ErrorHttp(400, 'La prórroga necesita una justificación.');
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        'UPDATE incidencia SET fecha_prorroga = $2, justificacion_prorroga = $3 WHERE num_reporte = $1', [id, fecha, just]);
      if (!r.rowCount) throw new ErrorHttp(404, 'No existe esa incidencia.');
    });
    res.json({ ok: true, mensaje: 'Prórroga registrada.' });
  } catch (e) { next(e); }
});

// POST /api/incidencias/:id/cerrar  -> cierre formal por la autoridad (resuelto)
rutasIncidencias.post('/:id/cerrar', async (req, res, next) => {
  try {
    soloInstitucion(req);
    const id = entero(req.params.id, 'id');
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        `UPDATE incidencia SET estado_reporte = 'resuelto', id_inst_cierra = $2,
                id_inst_verifica = COALESCE(id_inst_verifica, $2)
          WHERE num_reporte = $1 AND estado_reporte <> 'resuelto'`, [id, req.usuario.id]);
      if (!r.rowCount) throw new ErrorHttp(409, 'La incidencia no existe o ya estaba cerrada.');
    });
    res.json({ ok: true, mensaje: 'Incidencia cerrada.' });
  } catch (e) { next(e); }
});
