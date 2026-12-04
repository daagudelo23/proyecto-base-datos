// Reportes: la API sirve la definicion de cada reporte y sus datos (paginados y ordenables).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { REPORTES } from '../reportes.definiciones.js';

export const rutasReportes = express.Router();

const TIPO_SQL = { fecha: 'date', entero: 'integer', texto: 'varchar', estado: 'integer', categoria: 'integer', opciones: 'varchar' };
const LIMITE_EXPORTAR = 5000;

function buscarReporte(codigo, usuario) {
  const rep = REPORTES.find((r) => r.codigo === codigo);
  if (!rep) throw new ErrorHttp(404, 'No existe ese reporte.');
  if (!rep.perfiles.includes(usuario.perfil)) throw new ErrorHttp(403, 'No tienes permiso para este reporte.');
  return rep;
}

// Valida y convierte los parametros que llegan del navegador (cadenas vacias = sin filtro)
function leerParametros(rep, consulta) {
  return rep.params.map((p) => {
    let v = consulta[p.nombre];
    if ((v === undefined || v === '') && p.porDefecto !== undefined) v = p.porDefecto;
    if (v === undefined || v === '') return null;
    if (p.tipo === 'fecha' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ErrorHttp(400, `${p.etiqueta}: la fecha debe ser AAAA-MM-DD.`);
    if (['entero', 'estado', 'categoria'].includes(p.tipo)) {
      if (!Number.isInteger(Number(v))) throw new ErrorHttp(400, `${p.etiqueta}: debe ser un número entero.`);
      return Number(v);
    }
    if (p.tipo === 'opciones' && !p.opciones.includes(v)) throw new ErrorHttp(400, `${p.etiqueta}: valor no válido.`);
    return String(v);
  });
}

// GET /api/reportes  -> reportes disponibles para el perfil, con sus parametros y columnas
rutasReportes.get('/', (req, res) => {
  res.json(REPORTES.filter((r) => r.perfiles.includes(req.usuario.perfil))
    .map(({ codigo, titulo, descripcion, params, columnas, totales, orden, ordenDesc, nota }) =>
      ({ codigo, titulo, descripcion, params, columnas, totales, orden, ordenDesc: !!ordenDesc, nota })));
});

// GET /api/reportes/rep-01?desde=2026-10-01&page=1&size=10&sort=ranking&dir=asc[&export=1]
rutasReportes.get('/:codigo', async (req, res, next) => {
  try {
    const rep = buscarReporte(req.params.codigo, req.usuario);
    const valores = leerParametros(rep, req.query);
    const llamada = `${rep.funcion}(${rep.params.map((p, i) => `$${i + 1}::${TIPO_SQL[p.tipo]}`).join(', ')})`;
    const campos = rep.columnas.map((c) => c.campo);

    const exportar = req.query.export === '1';
    const size = exportar ? LIMITE_EXPORTAR : Math.min(Math.max(parseInt(req.query.size, 10) || 10, 1), 100);
    const page = exportar ? 1 : Math.max(parseInt(req.query.page, 10) || 1, 1);
    const sort = campos.includes(req.query.sort) ? req.query.sort : rep.orden;
    const dirPedido = String(req.query.dir || '').toLowerCase();
    const dir = dirPedido === 'desc' ? 'DESC' : dirPedido === 'asc' ? 'ASC' : (!req.query.sort && rep.ordenDesc ? 'DESC' : 'ASC');

    const datos = await conUsuario(req.usuario, async (c) => {
      const total = Number((await c.query(`SELECT count(*) AS n FROM ${llamada}`, valores)).rows[0].n);
      const filas = (await c.query(
        `SELECT ${campos.join(', ')} FROM ${llamada}
          ORDER BY ${sort} ${dir} NULLS LAST, ${campos[0]} ASC
          LIMIT ${size} OFFSET ${(page - 1) * size}`, valores)).rows;
      let totales = {};
      if (rep.totales.length) {
        const agregados = rep.totales.map((t) => `${t.expr ?? `${t.fn}(${t.campo})`} AS ${t.campo}`).join(', ');
        totales = (await c.query(`SELECT ${agregados} FROM ${llamada}`, valores)).rows[0];
      }
      return { total, totales, rows: filas };
    });

    res.json({
      codigo: rep.codigo, titulo: rep.titulo, emision: new Date().toISOString(),
      filtros: rep.params.map((p, i) => ({ nombre: p.nombre, etiqueta: p.etiqueta, valor: valores[i] })).filter((f) => f.valor !== null),
      page, size, sort, dir: dir.toLowerCase(), ...datos,
    });
  } catch (e) { next(e); }
});
