// MODULO DE SALOME: Territorio y Categorias.   (Autor: Salome Alburjas)
// Listados (paginado, busqueda y orden) y, para Institucion y Admin: crear, editar y borrar categorias y estados,
// mas el resumen de conservacion por estado (funcion resumen_conservacion_por_estado, db/12_modulo_salome.sql).
// Las reglas (nombre unico, estado con al menos un municipio, categoria con hitos que no se renombra, claves
// foraneas) las aplica la base de datos: esta API no las repite, solo deja pasar su mensaje (ver errores.js).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { requierePerfil } from '../auth.js';
import { listar, entero } from '../listado.js';

export const rutasTerritorio = express.Router();

const DESDE_ESTADOS = `(
  SELECT e.id_estado, e.nombre_estado,
         (SELECT count(*) FROM municipio m WHERE m.id_estado = e.id_estado) AS municipios,
         (SELECT count(*) FROM parroquia p WHERE p.id_estado = e.id_estado) AS parroquias,
         (SELECT count(*) FROM hito h WHERE h.id_estado = e.id_estado) AS hitos
    FROM estado e) AS t`;

const DESDE_CATEGORIAS = `(
  SELECT c.id_cat, c.nombre,
         (SELECT count(*) FROM clasifica_hito ch WHERE ch.id_cat = c.id_cat) AS hitos,
         (SELECT count(*) FROM clasifica_ruta cr WHERE cr.id_cat = c.id_cat) AS rutas
    FROM categoria c) AS t`;

// GET /api/territorio/estados?page&size&q&sort&dir
rutasTerritorio.get('/estados', async (req, res, next) => {
  try {
    res.json(await conUsuario(req.usuario, (c) => listar(c, {
      desde: DESDE_ESTADOS,
      columnas: ['id_estado', 'nombre_estado', 'municipios', 'parroquias', 'hitos'],
      buscarEn: ['nombre_estado'],
      consulta: req.query,
      ordenPorDefecto: 'nombre_estado',
    })));
  } catch (e) { next(e); }
});

// GET /api/territorio/categorias?page&size&q&sort&dir
rutasTerritorio.get('/categorias', async (req, res, next) => {
  try {
    res.json(await conUsuario(req.usuario, (c) => listar(c, {
      desde: DESDE_CATEGORIAS,
      columnas: ['id_cat', 'nombre', 'hitos', 'rutas'],
      buscarEn: ['nombre'],
      consulta: req.query,
      ordenPorDefecto: 'nombre',
    })));
  } catch (e) { next(e); }
});

// ---------------------------------------------------------------- Escritura (Institucion y Admin)
const soloInstitucion = requierePerfil('funcionario', 'admin');

// Texto recortado; vacio = null (la base rechaza el NOT NULL)
const texto = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

function idDe(req) {
  const id = entero(req.params.id, 'id');
  if (id === undefined) throw new ErrorHttp(400, 'Falta el identificador.');
  return id;
}

// POST /api/territorio/categorias  { nombre }
rutasTerritorio.post('/categorias', soloInstitucion, async (req, res, next) => {
  try {
    const fila = await conUsuario(req.usuario, async (c) => (await c.query(
      'INSERT INTO categoria (nombre) VALUES ($1) RETURNING id_cat, nombre', [texto(req.body?.nombre)])).rows[0]);
    res.status(201).json(fila);
  } catch (e) { next(e); }
});

// PUT /api/territorio/categorias/:id  { nombre }   (RF-02: la base impide renombrar si tiene hitos o rutas)
rutasTerritorio.put('/categorias/:id', soloInstitucion, async (req, res, next) => {
  try {
    const id = idDe(req);
    const fila = await conUsuario(req.usuario, async (c) => (await c.query(
      'UPDATE categoria SET nombre = $1 WHERE id_cat = $2 RETURNING id_cat, nombre', [texto(req.body?.nombre), id])).rows[0]);
    if (!fila) throw new ErrorHttp(404, 'No existe esa categoría.');
    res.json(fila);
  } catch (e) { next(e); }
});

// DELETE /api/territorio/categorias/:id
rutasTerritorio.delete('/categorias/:id', soloInstitucion, async (req, res, next) => {
  try {
    const id = idDe(req);
    const n = await conUsuario(req.usuario, async (c) => (await c.query('DELETE FROM categoria WHERE id_cat = $1', [id])).rowCount);
    if (!n) throw new ErrorHttp(404, 'No existe esa categoría.');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// POST /api/territorio/estados  { nombre_estado, nombre_municipio }
// El estado y su primer municipio van en la misma transaccion. RR-01 (todo estado tiene al menos un municipio)
// es un trigger diferido: si no viene municipio, la base lo rechaza al COMMIT y ese mensaje llega a la pantalla.
rutasTerritorio.post('/estados', soloInstitucion, async (req, res, next) => {
  try {
    const municipio = texto(req.body?.nombre_municipio);
    const fila = await conUsuario(req.usuario, async (c) => {
      const estado = (await c.query(
        'INSERT INTO estado (nombre_estado) VALUES ($1) RETURNING id_estado, nombre_estado', [texto(req.body?.nombre_estado)])).rows[0];
      if (municipio) {
        await c.query('INSERT INTO municipio (id_estado, nombre_municipio) VALUES ($1, $2)', [estado.id_estado, municipio]);
      }
      return estado;
    });
    res.status(201).json(fila);
  } catch (e) { next(e); }
});

// PUT /api/territorio/estados/:id  { nombre_estado }
rutasTerritorio.put('/estados/:id', soloInstitucion, async (req, res, next) => {
  try {
    const id = idDe(req);
    const fila = await conUsuario(req.usuario, async (c) => (await c.query(
      'UPDATE estado SET nombre_estado = $1 WHERE id_estado = $2 RETURNING id_estado, nombre_estado',
      [texto(req.body?.nombre_estado), id])).rows[0]);
    if (!fila) throw new ErrorHttp(404, 'No existe ese estado.');
    res.json(fila);
  } catch (e) { next(e); }
});

// DELETE /api/territorio/estados/:id   (la clave foranea fk_municipio_estado impide borrar si tiene municipios)
rutasTerritorio.delete('/estados/:id', soloInstitucion, async (req, res, next) => {
  try {
    const id = idDe(req);
    const n = await conUsuario(req.usuario, async (c) => (await c.query('DELETE FROM estado WHERE id_estado = $1', [id])).rowCount);
    if (!n) throw new ErrorHttp(404, 'No existe ese estado.');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// GET /api/territorio/resumen-conservacion[?id_estado=10]  -> una fila por estado (incluye los que no tienen hitos)
rutasTerritorio.get('/resumen-conservacion', soloInstitucion, async (req, res, next) => {
  try {
    const idEstado = entero(req.query.id_estado, 'id_estado') ?? null;
    const filas = await conUsuario(req.usuario, async (c) =>
      (await c.query('SELECT * FROM resumen_conservacion_por_estado($1)', [idEstado])).rows);
    res.json({ total: filas.length, rows: filas });
  } catch (e) { next(e); }
});
