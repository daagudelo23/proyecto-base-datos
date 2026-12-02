// Listados con paginado, busqueda y orden dinamico (requisito de la profesora para toda tabla).
// Todo nombre de columna que llega del navegador se valida contra una lista blanca.
import { ErrorHttp } from './errores.js';

/**
 * @param client   conexion (ya con el rol del usuario)
 * @param opciones.desde      fragmento SQL FROM (constante del servidor, nunca texto del usuario)
 * @param opciones.columnas   columnas que se devuelven y por las que se puede ordenar
 * @param opciones.buscarEn   columnas donde busca el texto "q" (sin acentos ni mayusculas)
 * @param opciones.filtros    [{ columna, valor, tipo? }] condiciones de igualdad ya validadas
 * @param opciones.consulta   req.query: page, size, q, sort, dir
 * @param opciones.ordenPorDefecto  columna de orden inicial
 */
export async function listar(client, { desde, columnas, buscarEn = [], filtros = [], consulta = {}, ordenPorDefecto }) {
  const size = Math.min(Math.max(parseInt(consulta.size, 10) || 10, 1), 100);
  const page = Math.max(parseInt(consulta.page, 10) || 1, 1);
  const sort = columnas.includes(consulta.sort) ? consulta.sort : (ordenPorDefecto || columnas[0]);
  const dir = String(consulta.dir).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const condiciones = [];
  const valores = [];
  for (const f of filtros) {
    if (f.valor === undefined || f.valor === null || f.valor === '') continue;
    valores.push(f.valor);
    condiciones.push(`${f.columna} = $${valores.length}${f.tipo ? '::' + f.tipo : ''}`);
  }
  const q = String(consulta.q || '').trim();
  if (q && buscarEn.length) {
    valores.push(q);
    const n = valores.length;
    condiciones.push('(' + buscarEn.map((c) => `f_norm(${c}::text) LIKE '%' || f_norm($${n}) || '%'`).join(' OR ') + ')');
  }
  const donde = condiciones.length ? 'WHERE ' + condiciones.join(' AND ') : '';

  const total = Number((await client.query(`SELECT count(*) AS n FROM ${desde} ${donde}`, valores)).rows[0].n);
  const filas = (await client.query(
    `SELECT ${columnas.join(', ')} FROM ${desde} ${donde}
      ORDER BY ${sort} ${dir}, ${columnas[0]} ASC
      LIMIT ${size} OFFSET ${(page - 1) * size}`, valores)).rows;

  return { total, page, size, sort, dir: dir.toLowerCase(), rows: filas };
}

export function entero(valor, nombre) {
  if (valor === undefined || valor === '') return undefined;
  const n = Number(valor);
  if (!Number.isInteger(n)) throw new ErrorHttp(400, `El parámetro ${nombre} debe ser un número entero.`);
  return n;
}
