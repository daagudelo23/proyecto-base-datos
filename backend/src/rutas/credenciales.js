// Credenciales digitales de acceso: el visitante las compra y las cancela; el comercio o el guia las verifica y canjea
// (RF-14, RF-15, PN-07). Las reglas (canje unico, dia y horario, validador) las aplican los triggers de la base de datos.
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { listar, entero } from '../listado.js';
import { ahoraLocal, convertir } from '../crud.js';

export const rutasCredenciales = express.Router();

const DESDE = `(SELECT c.codigo_verificacion, c.tipo_objeto,
                       COALESCE(h.nombre, s.tipologia || ' ' || s.codigo) AS objeto,
                       c.fecha_hora_programada, c.cantidad_beneficiarios, c.monto_abonado, c.estado_credencial,
                       c.fecha_hora_canje, c.id_visitante, c.id_validador
                  FROM credencial c
                  LEFT JOIN hito h ON h.id_hito = c.id_hito
                  LEFT JOIN servicio s ON s.id_servicio = c.id_servicio) AS t`;
const COLUMNAS = ['codigo_verificacion', 'tipo_objeto', 'objeto', 'fecha_hora_programada', 'cantidad_beneficiarios',
  'monto_abonado', 'estado_credencial', 'fecha_hora_canje'];
const ESTADOS = ['emitido', 'canjeado', 'cancelado', 'vencido'];

function codigo() {
  return `CR-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase()}`;
}

// GET /api/credenciales   (cada rol ve las suyas por la seguridad por filas; la institucion ve todas)
rutasCredenciales.get('/', async (req, res, next) => {
  try {
    const estado = req.query.estado_credencial;
    if (estado && !ESTADOS.includes(estado)) throw new ErrorHttp(400, 'Estado no válido.');
    res.json(await conUsuario(req.usuario, (c) => listar(c, {
      desde: DESDE,
      columnas: COLUMNAS,
      buscarEn: ['codigo_verificacion', 'objeto', 'estado_credencial'],
      filtros: [{ columna: 'estado_credencial', valor: estado }],
      consulta: req.query,
      ordenPorDefecto: 'fecha_hora_programada',
    })));
  } catch (e) { next(e); }
});

// GET /api/credenciales/verificar/:codigo  -> autenticidad y vigencia (PN-07)
rutasCredenciales.get('/verificar/:codigo', async (req, res, next) => {
  try {
    const r = await conUsuario(req.usuario, async (c) =>
      (await c.query('SELECT * FROM verificar_credencial($1)', [String(req.params.codigo).trim()])).rows[0]);
    res.json(r);
  } catch (e) { next(e); }
});

// POST /api/credenciales  (visitante compra)
//   { tipo_objeto: 'hito'|'servicio', id_hito | id_servicio, id_validador (solo hito), fecha_hora_programada,
//     cantidad_beneficiarios, monto_abonado? }
rutasCredenciales.post('/', async (req, res, next) => {
  try {
    if (req.usuario.perfil !== 'visitante') throw new ErrorHttp(403, 'Solo un visitante compra credenciales.');
    const b = req.body || {};
    if (!['hito', 'servicio'].includes(b.tipo_objeto)) throw new ErrorHttp(400, 'Elige si es para un hito o para un servicio.');
    const programada = convertir({ tipo: 'fechahora', etiqueta: 'Fecha y hora de la visita' }, 'fecha_hora_programada', b.fecha_hora_programada ?? '');
    const benef = convertir({ tipo: 'entero', etiqueta: 'Cantidad de personas' }, 'cantidad_beneficiarios', b.cantidad_beneficiarios ?? 1);
    const objetoId = entero(b.tipo_objeto === 'hito' ? b.id_hito : b.id_servicio, 'objeto');
    if (objetoId === undefined) throw new ErrorHttp(400, 'Elige el hito o el servicio.');

    const cod = await conUsuario(req.usuario, async (c) => {
      let validador;
      let monto = b.monto_abonado === undefined || b.monto_abonado === '' ? null : convertir({ tipo: 'numero', etiqueta: 'Monto' }, 'monto_abonado', b.monto_abonado);
      if (b.tipo_objeto === 'servicio') {
        const s = (await c.query('SELECT id_comercio, precio FROM servicio WHERE id_servicio = $1', [objetoId])).rows[0];
        if (!s) throw new ErrorHttp(404, 'No existe ese servicio.');
        validador = s.id_comercio;                       // lo valida el comercio que presta el servicio
        if (monto === null) monto = Number(s.precio) * benef;
      } else {
        validador = entero(b.id_validador, 'id_validador');
        if (validador === undefined) throw new ErrorHttp(400, 'Elige quién validará la entrada (comercio o guía).');
        if (monto === null) monto = 0;
      }
      const nuevo = codigo();
      await c.query(
        `INSERT INTO credencial (codigo_verificacion, fecha_hora_programada, monto_abonado, cantidad_beneficiarios,
                                 estado_credencial, id_visitante, id_validador, tipo_objeto, id_hito, id_servicio)
         VALUES ($1, $2, $3, $4, 'emitido', $5, $6, $7, $8, $9)`,
        [nuevo, programada, monto, benef, req.usuario.id, validador, b.tipo_objeto,
          b.tipo_objeto === 'hito' ? objetoId : null, b.tipo_objeto === 'servicio' ? objetoId : null]);
      return nuevo;
    });
    res.status(201).json({ ok: true, id: cod, mensaje: `Credencial emitida. Código de verificación: ${cod}` });
  } catch (e) { next(e); }
});

// POST /api/credenciales/:codigo/cancelar  (el visitante cancela una credencial suya sin canjear)
rutasCredenciales.post('/:codigo/cancelar', async (req, res, next) => {
  try {
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        `UPDATE credencial SET estado_credencial = 'cancelado'
          WHERE codigo_verificacion = $1 AND estado_credencial = 'emitido'`, [req.params.codigo]);
      if (!r.rowCount) throw new ErrorHttp(409, 'Solo puedes cancelar una credencial tuya que esté emitida.');
    });
    res.json({ ok: true, mensaje: 'Credencial cancelada.' });
  } catch (e) { next(e); }
});

// POST /api/credenciales/:codigo/canjear  { fecha_hora_canje? }  (comercio o guia que la valida)
rutasCredenciales.post('/:codigo/canjear', async (req, res, next) => {
  try {
    if (!['comercio', 'guia'].includes(req.usuario.perfil)) throw new ErrorHttp(403, 'Solo el comercio o el guía validador puede canjear.');
    const cuando = req.body?.fecha_hora_canje
      ? convertir({ tipo: 'fechahora', etiqueta: 'Fecha y hora del canje' }, 'fecha_hora_canje', req.body.fecha_hora_canje)
      : ahoraLocal();
    await conUsuario(req.usuario, async (c) => {
      const r = await c.query(
        `UPDATE credencial SET fecha_hora_canje = $2, estado_credencial = 'canjeado'
          WHERE codigo_verificacion = $1`, [req.params.codigo, cuando]);
      if (!r.rowCount) throw new ErrorHttp(404, 'No existe esa credencial entre las que tú validas.');
    });
    res.json({ ok: true, mensaje: 'Credencial canjeada.' });
  } catch (e) { next(e); }
});
