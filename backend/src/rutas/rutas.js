// Rutas turisticas: listado paginado y ficha de ruta (PN-02, PN-03, PN-04, PN-06, VA-02).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { listar, entero } from '../listado.js';
import { convertir, recoger } from '../crud.js';

export const rutasRutas = express.Router();

const COLUMNAS = ['id_ruta', 'nombre_ruta', 'estado_origen', 'nombre_municipio_origen', 'estado_destino',
  'tipo_ruta', 'duracion_min', 'nivel_dificultad', 'categorias', 'calificacion_promedio',
  'seguridad_promedio', 'n_evaluaciones', 'semaforo', 'id_guia', 'id_creador'];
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

// ======================================================================================
// CRUD de rutas con constructor de itinerario (RF-08, RF-09, RF-10)
//   * Visitante  -> crea y administra SUS rutas dinamicas.
//   * Guia       -> crea y administra SUS rutas fijas.
//   * Institucion / administrador -> rutas fijas (eligen el guia).
// El cuerpo trae los datos de la ruta + categorias[] + items[{tipo:'hito'|'parada', ref}] (en orden) +
// vias[] (una por tramo) o id_via_defecto + modalidades[] (solo dinamicas) + id_guia (solo fijas, institucion).
// Las reglas (al menos un elemento, un tramo y una categoria; una modalidad preferida; vias cerradas...) las aplica
// la base de datos al terminar la transaccion.
// ======================================================================================
const CAMPOS_RUTA = {
  nombre_ruta: { tipo: 'texto', requerido: true, etiqueta: 'Nombre de la ruta' },
  id_estado_origen: { tipo: 'entero', requerido: true, etiqueta: 'Estado de origen' },
  nombre_municipio_origen: { tipo: 'texto', requerido: true, etiqueta: 'Municipio de origen' },
  id_estado_destino: { tipo: 'entero', requerido: true, etiqueta: 'Estado de destino' },
  nombre_municipio_destino: { tipo: 'texto', requerido: true, etiqueta: 'Municipio de destino' },
  duracion_min: { tipo: 'entero', requerido: true, etiqueta: 'Duración (min)' },
  nivel_dificultad: { tipo: 'texto', requerido: true, etiqueta: 'Dificultad', opciones: NIVELES },
  narracion: { tipo: 'texto', etiqueta: 'Narración' },
  horario_inicio: { tipo: 'hora', requerido: true, etiqueta: 'Mejor horario de inicio' },
};

function listaEnteros(valor, nombre) {
  if (valor === undefined) return undefined;
  if (!Array.isArray(valor)) throw new ErrorHttp(400, `${nombre}: debe ser una lista.`);
  return valor.map((v) => convertir({ tipo: 'entero', etiqueta: nombre }, nombre, v));
}

function leerItems(valor) {
  if (valor === undefined) return undefined;
  if (!Array.isArray(valor) || valor.length < 1) throw new ErrorHttp(400, 'La ruta necesita al menos un elemento en el itinerario.');
  return valor.map((x) => {
    if (x?.tipo === 'hito') return { tipo: 'hito', ref: convertir({ tipo: 'entero', etiqueta: 'Hito' }, 'hito', x.ref) };
    if (x?.tipo === 'parada') return { tipo: 'parada', ref: String(x.ref).trim() };
    throw new ErrorHttp(400, 'Cada elemento del itinerario debe ser un hito o una parada.');
  });
}

async function guardarItinerario(c, idRuta, items, cuerpo) {
  await c.query('DELETE FROM tramo_ruta WHERE id_ruta = $1', [idRuta]);
  await c.query('DELETE FROM item_itinerario WHERE id_ruta = $1', [idRuta]);
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    await c.query(
      `INSERT INTO item_itinerario (id_ruta, nro_orden, tipo_item, id_hito, cod_parada) VALUES ($1, $2, $3, $4, $5)`,
      [idRuta, i + 1, it.tipo, it.tipo === 'hito' ? it.ref : null, it.tipo === 'parada' ? it.ref : null]);
  }
  const vias = listaEnteros(cuerpo.vias, 'vias') || [];
  const porDefecto = cuerpo.id_via_defecto ? convertir({ tipo: 'entero', etiqueta: 'Vía' }, 'id_via_defecto', cuerpo.id_via_defecto) : undefined;
  for (let k = 1; k < items.length; k += 1) {
    const via = vias[k - 1] ?? porDefecto;
    if (via === undefined) throw new ErrorHttp(400, 'Elige la vía por la que se recorre el itinerario.');
    await c.query(
      'INSERT INTO tramo_ruta (id_ruta, nro_tramo, id_via, orden_inicio, orden_fin) VALUES ($1, $2, $3, $4, $5)',
      [idRuta, k, via, k, k + 1]);
  }
  if (items.length === 1) {
    // Una ruta de un solo elemento tambien necesita un tramo de via (regla RR-25)
    const via = vias[0] ?? porDefecto;
    if (via === undefined) throw new ErrorHttp(400, 'Elige la vía de la ruta.');
    await c.query('INSERT INTO tramo_ruta (id_ruta, nro_tramo, id_via, orden_inicio, orden_fin) VALUES ($1, 1, $2, 1, 1)', [idRuta, via]);
  }
}

async function reemplazar(c, tabla, fk, id, col, valores) {
  if (valores === undefined) return;
  await c.query(`DELETE FROM ${tabla} WHERE ${fk} = $1`, [id]);
  for (const v of [...new Set(valores)]) await c.query(`INSERT INTO ${tabla} (${fk}, ${col}) VALUES ($1, $2)`, [id, v]);
}

// GET /api/rutas/:id/edicion
rutasRutas.get('/:id/edicion', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    const datos = await conUsuario(req.usuario, async (c) => {
      const r = (await c.query(
        `SELECT r.*, rf.id_guia, (rd.id_ruta IS NOT NULL) AS es_dinamica
           FROM ruta r LEFT JOIN ruta_fija rf ON rf.id_ruta = r.id_ruta LEFT JOIN ruta_dinamica rd ON rd.id_ruta = r.id_ruta
          WHERE r.id_ruta = $1`, [id])).rows[0];
      if (!r) return null;
      r.tipo = r.es_dinamica ? 'dinamica' : 'fija';
      r.categorias = (await c.query('SELECT id_cat AS v FROM clasifica_ruta WHERE id_ruta = $1 ORDER BY 1', [id])).rows.map((x) => x.v);
      r.modalidades = (await c.query('SELECT id_modalidad AS v FROM prefiere_modalidad WHERE id_ruta = $1 ORDER BY 1', [id])).rows.map((x) => x.v);
      r.items = (await c.query(
        `SELECT tipo_item AS tipo, COALESCE(id_hito::text, cod_parada) AS ref FROM item_itinerario WHERE id_ruta = $1 ORDER BY nro_orden`, [id])).rows;
      r.vias = (await c.query('SELECT id_via AS v FROM tramo_ruta WHERE id_ruta = $1 ORDER BY nro_tramo', [id])).rows.map((x) => x.v);
      return r;
    });
    if (!datos) throw new ErrorHttp(404, 'No existe esa ruta.');
    res.json(datos);
  } catch (e) { next(e); }
});

// POST /api/rutas
rutasRutas.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const perfil = req.usuario.perfil;
    const { cols, vals } = recoger({ campos: CAMPOS_RUTA }, b, 'crear', req.usuario);
    const categorias = listaEnteros(b.categorias, 'categorias') || [];
    const items = leerItems(b.items);
    if (!items) throw new ErrorHttp(400, 'La ruta necesita al menos un elemento en el itinerario.');
    const modalidades = listaEnteros(b.modalidades, 'modalidades') || [];
    let idGuia;
    if (perfil === 'guia') idGuia = req.usuario.id;
    else if (perfil === 'funcionario' || perfil === 'admin') {
      idGuia = entero(b.id_guia, 'id_guia');
      if (idGuia === undefined) throw new ErrorHttp(400, 'Elige el guía que cura la ruta fija.');
    }
    const id = await conUsuario(req.usuario, async (c) => {
      const r = await c.query(`INSERT INTO ruta (${cols.join(', ')}) VALUES (${vals.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id_ruta`, vals);
      const idRuta = r.rows[0].id_ruta;
      if (perfil === 'visitante') {
        await c.query('INSERT INTO ruta_dinamica (id_ruta, id_visitante) VALUES ($1, $2)', [idRuta, req.usuario.id]);
        await reemplazar(c, 'prefiere_modalidad', 'id_ruta', idRuta, 'id_modalidad', modalidades);
      } else {
        await c.query('INSERT INTO ruta_fija (id_ruta, id_guia) VALUES ($1, $2)', [idRuta, idGuia]);
      }
      await reemplazar(c, 'clasifica_ruta', 'id_ruta', idRuta, 'id_cat', categorias);
      await guardarItinerario(c, idRuta, items, b);
      return idRuta;
    });
    res.status(201).json({ ok: true, id, mensaje: 'Ruta creada.' });
  } catch (e) { next(e); }
});

// PUT /api/rutas/:id
rutasRutas.put('/:id', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    const b = req.body || {};
    const perfil = req.usuario.perfil;
    const { cols, vals } = recoger({ campos: CAMPOS_RUTA }, b, 'editar', req.usuario);
    const categorias = listaEnteros(b.categorias, 'categorias');
    const items = leerItems(b.items);
    const modalidades = listaEnteros(b.modalidades, 'modalidades');
    await conUsuario(req.usuario, async (c) => {
      if (cols.length) {
        const r = await c.query(`UPDATE ruta SET ${cols.map((x, i) => `${x} = $${i + 1}`).join(', ')} WHERE id_ruta = $${cols.length + 1}`, [...vals, id]);
        if (!r.rowCount) throw new ErrorHttp(403, 'No existe esa ruta o no es tuya.');
      } else {
        const ok = (await c.query('SELECT 1 FROM ruta WHERE id_ruta = $1', [id])).rowCount;
        if (!ok) throw new ErrorHttp(404, 'No existe esa ruta.');
      }
      await reemplazar(c, 'clasifica_ruta', 'id_ruta', id, 'id_cat', categorias);
      if (perfil === 'visitante') await reemplazar(c, 'prefiere_modalidad', 'id_ruta', id, 'id_modalidad', modalidades);
      if ((perfil === 'funcionario' || perfil === 'admin') && b.id_guia) {
        await c.query('UPDATE ruta_fija SET id_guia = $2 WHERE id_ruta = $1', [id, entero(b.id_guia, 'id_guia')]);
      }
      if (items) await guardarItinerario(c, id, items, b);
    });
    res.json({ ok: true, mensaje: 'Ruta guardada.' });
  } catch (e) { next(e); }
});

// DELETE /api/rutas/:id  -> procedimiento eliminar_ruta (no se elimina si tiene recorridos o experiencias)
rutasRutas.delete('/:id', async (req, res, next) => {
  try {
    const id = entero(req.params.id, 'id');
    await conUsuario(req.usuario, (c) => c.query('CALL eliminar_ruta($1)', [id]));
    res.json({ ok: true, mensaje: 'Ruta eliminada.' });
  } catch (e) { next(e); }
});
