// Motor CRUD generico: a partir de una configuracion de entidad monta las rutas de la API
//   GET /            listado paginado (busqueda y orden)
//   GET /:id/edicion datos editables de un registro (incluye ubicacion y relaciones N:M)
//   POST /           crear          PUT /:id   editar          DELETE /:id   eliminar
// Las REGLAS (integridad, permisos, filas visibles) las aplica PostgreSQL: este archivo solo valida el formato
// de los datos y arma las sentencias. Los errores de la base de datos llegan al navegador (ver errores.js).
import { ErrorHttp } from './errores.js';
import { conUsuario } from './db.js';
import { listar, entero } from './listado.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}(:\d{2})?$/;
const FECHAHORA = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/;

export function ahoraLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// Convierte y valida un valor segun el tipo declarado del campo
export function convertir(spec, nombre, valor) {
  const etiqueta = spec.etiqueta || nombre;
  switch (spec.tipo) {
    case 'entero': {
      const n = Number(valor);
      if (!Number.isInteger(n)) throw new ErrorHttp(400, `${etiqueta}: debe ser un número entero.`);
      return n;
    }
    case 'numero': {
      const n = Number(valor);
      if (Number.isNaN(n)) throw new ErrorHttp(400, `${etiqueta}: debe ser un número.`);
      return n;
    }
    case 'bool': return valor === true || valor === 'true' || valor === 1 || valor === '1';
    case 'fecha':
      if (!FECHA.test(valor)) throw new ErrorHttp(400, `${etiqueta}: la fecha debe ser AAAA-MM-DD.`);
      return valor;
    case 'hora':
      if (!HORA.test(valor)) throw new ErrorHttp(400, `${etiqueta}: la hora debe ser HH:MM.`);
      return valor;
    case 'fechahora':
      if (!FECHAHORA.test(valor)) throw new ErrorHttp(400, `${etiqueta}: fecha y hora no válidas.`);
      return String(valor).replace('T', ' ');
    default: {
      const t = String(valor).trim();
      if (spec.opciones && !spec.opciones.includes(t)) throw new ErrorHttp(400, `${etiqueta}: valor no válido.`);
      return t;
    }
  }
}

// Arma columnas y valores a guardar a partir del cuerpo de la peticion
export function recoger(cfg, cuerpo, modo, usuario) {
  const cols = [];
  const vals = [];
  for (const [nombre, spec] of Object.entries(cfg.campos)) {
    if (modo === 'editar' && (spec.soloCrear || spec.forzado || spec.fijo !== undefined || spec.ahora || spec.generar)) continue;
    let v = cuerpo[nombre];
    if (modo === 'crear') {
      if (spec.forzado && spec.forzado.includes(usuario.perfil)) v = usuario.id;
      else if (spec.fijo !== undefined) v = spec.fijo;
      else if ((v === undefined || v === null || v === '') && spec.ahora) v = ahoraLocal();
      else if (spec.generar) v = spec.generar();
    }
    if (v === undefined) {
      if (modo === 'crear' && spec.requerido) throw new ErrorHttp(400, `Falta el dato: ${spec.etiqueta || nombre}.`);
      continue;
    }
    cols.push(nombre);
    if (v === null || v === '') {
      if (spec.requerido) throw new ErrorHttp(400, `Falta el dato: ${spec.etiqueta || nombre}.`);
      vals.push(null);
    } else {
      vals.push(convertir(spec, nombre, v));
    }
  }
  return { cols, vals };
}

function ubicacionDe(cuerpo, obligatoria) {
  const t = ['latitud', 'longitud', 'elevacion'];
  const hay = t.some((k) => cuerpo[k] !== undefined && cuerpo[k] !== '' && cuerpo[k] !== null);
  if (!hay && !obligatoria) return null;
  return t.map((k) => {
    const n = Number(cuerpo[k]);
    if (cuerpo[k] === undefined || cuerpo[k] === '' || cuerpo[k] === null || Number.isNaN(n)) {
      throw new ErrorHttp(400, `Falta o no es válido el dato: ${k}.`);
    }
    return n;
  });
}

function clave(cfg, valor) {
  if (cfg.pkTipo === 'texto') return String(valor);
  return entero(valor, cfg.pk);
}

async function reemplazarRelaciones(client, cfg, id, cuerpo) {
  for (const rel of cfg.relaciones || []) {
    const lista = cuerpo[rel.clave];
    if (!Array.isArray(lista)) continue;
    await client.query(`DELETE FROM ${rel.tabla} WHERE ${rel.fk} = $1`, [id]);
    for (const v of [...new Set(lista)]) {
      await client.query(`INSERT INTO ${rel.tabla} (${rel.fk}, ${rel.col}) VALUES ($1, $2)`, [id, Number(v)]);
    }
  }
}

export async function leerParaEditar(client, cfg, id) {
  const base = cfg.ubicacion
    ? `SELECT t.*, u.latitud, u.longitud, u.elevacion FROM ${cfg.tabla} t LEFT JOIN ubicacion u ON u.id_ubicacion = t.${cfg.ubicacion.fk}`
    : `SELECT t.* FROM ${cfg.tabla} t`;
  const fila = (await client.query(`${base} WHERE t.${cfg.pk} = $1`, [id])).rows[0];
  if (!fila) return null;
  for (const rel of cfg.relaciones || []) {
    fila[rel.clave] = (await client.query(`SELECT ${rel.col} AS v FROM ${rel.tabla} WHERE ${rel.fk} = $1 ORDER BY 1`, [id])).rows.map((r) => r.v);
  }
  return fila;
}

export async function insertar(client, cfg, cuerpo, usuario) {
  const { cols, vals } = recoger(cfg, cuerpo, 'crear', usuario);
  if (cfg.ubicacion) {
    const u = ubicacionDe(cuerpo, true);
    const r = await client.query('INSERT INTO ubicacion (latitud, longitud, elevacion) VALUES ($1, $2, $3) RETURNING id_ubicacion', u);
    cols.push(cfg.ubicacion.fk);
    vals.push(r.rows[0].id_ubicacion);
  }
  const marcas = vals.map((_, i) => `$${i + 1}`).join(', ');
  const r = await client.query(`INSERT INTO ${cfg.tabla} (${cols.join(', ')}) VALUES (${marcas}) RETURNING ${cfg.pk}`, vals);
  const id = r.rows[0][cfg.pk];
  await reemplazarRelaciones(client, cfg, id, cuerpo);
  return id;
}

export async function actualizar(client, cfg, id, cuerpo, usuario) {
  const { cols, vals } = recoger(cfg, cuerpo, 'editar', usuario);
  const actual = (await client.query(`SELECT ${cfg.ubicacion ? cfg.ubicacion.fk : cfg.pk} AS x FROM ${cfg.tabla} WHERE ${cfg.pk} = $1`, [id])).rows[0];
  if (!actual) throw new ErrorHttp(404, 'No existe ese registro o no tienes permiso para verlo.');
  if (cols.length) {
    const sets = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
    const r = await client.query(`UPDATE ${cfg.tabla} SET ${sets} WHERE ${cfg.pk} = $${cols.length + 1}`, [...vals, id]);
    if (!r.rowCount) throw new ErrorHttp(403, 'No tienes permiso para modificar este registro.');
  }
  if (cfg.ubicacion) {
    const u = ubicacionDe(cuerpo, false);
    if (u) await client.query('UPDATE ubicacion SET latitud = $1, longitud = $2, elevacion = $3 WHERE id_ubicacion = $4', [...u, actual.x]);
  }
  await reemplazarRelaciones(client, cfg, id, cuerpo);
}

function exigirPerfil(cfg, usuario) {
  if (cfg.perfiles && !cfg.perfiles.includes(usuario.perfil)) {
    throw new ErrorHttp(403, 'No tienes permiso para esta operación.');
  }
}

// Monta las rutas CRUD sobre un router de Express
export function montarCrud(router, cfg) {
  if (cfg.lista !== false) {
    router.get('/', async (req, res, next) => {
      try {
        const filtros = (cfg.filtros || []).map((f) => ({
          columna: f.columna || f.param,
          valor: f.tipo === 'entero' ? entero(req.query[f.param], f.param) : req.query[f.param],
        }));
        if (cfg.mios && cfg.mios.perfiles.includes(req.usuario.perfil)) {
          filtros.push({ columna: cfg.mios.columna, valor: req.usuario.id });
        }
        res.json(await conUsuario(req.usuario, (c) => listar(c, {
          desde: cfg.desde || cfg.tabla,
          columnas: cfg.columnas,
          buscarEn: cfg.buscarEn || [],
          filtros,
          consulta: req.query,
          ordenPorDefecto: cfg.orden,
        })));
      } catch (e) { next(e); }
    });
  }

  router.get('/:id/edicion', async (req, res, next) => {
    try {
      const id = clave(cfg, req.params.id);
      const fila = await conUsuario(req.usuario, (c) => leerParaEditar(c, cfg, id));
      if (!fila) throw new ErrorHttp(404, 'No existe ese registro o no tienes permiso para verlo.');
      res.json(fila);
    } catch (e) { next(e); }
  });

  router.post('/', async (req, res, next) => {
    try {
      exigirPerfil(cfg, req.usuario);
      const id = await conUsuario(req.usuario, (c) => insertar(c, cfg, req.body || {}, req.usuario));
      res.status(201).json({ ok: true, id, mensaje: 'Registro creado.' });
    } catch (e) { next(e); }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      exigirPerfil(cfg, req.usuario);
      const id = clave(cfg, req.params.id);
      await conUsuario(req.usuario, (c) => actualizar(c, cfg, id, req.body || {}, req.usuario));
      res.json({ ok: true, mensaje: 'Cambios guardados.' });
    } catch (e) { next(e); }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      exigirPerfil(cfg, req.usuario);
      const id = clave(cfg, req.params.id);
      const avisos = [];
      const alAvisar = (n) => avisos.push(n.message);
      await conUsuario(req.usuario, async (c) => {
        c.on('notice', alAvisar);
        try {
          if (cfg.antesEliminar) await cfg.antesEliminar(c, id);
          if (cfg.eliminarSql) {
            const existe = await c.query(`SELECT 1 FROM ${cfg.tabla} WHERE ${cfg.pk} = $1`, [id]);
            if (!existe.rowCount) throw new ErrorHttp(404, 'No existe ese registro o no tienes permiso para verlo.');
            await c.query(cfg.eliminarSql, [id]);
          } else {
            const r = await c.query(`DELETE FROM ${cfg.tabla} WHERE ${cfg.pk} = $1`, [id]);
            if (!r.rowCount) throw new ErrorHttp(404, 'No existe ese registro o no tienes permiso para eliminarlo.');
          }
        } finally {
          c.removeListener('notice', alAvisar);
        }
      });
      res.json({ ok: true, mensaje: avisos.length ? avisos.join(' ') : 'Registro eliminado.' });
    } catch (e) { next(e); }
  });
}
