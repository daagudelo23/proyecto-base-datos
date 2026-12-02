// MODULO DE SALOME: Territorio y Categorias.
// Aqui ya funcionan los dos listados (con paginado, busqueda y orden). Falta lo que le toca a Salome:
//   TODO 1  Crear, editar y borrar estados, municipios, parroquias y categorias (POST, PUT, DELETE).
//           Usa conUsuario(req.usuario, ...) como en hitos.js, y requierePerfil('funcionario', 'admin').
//           Las reglas de la base de datos (nombre unico, estado con al menos un municipio, categoria con hitos
//           que no se renombra...) ya estan en db/02_triggers.sql: los errores llegan solos al navegador.
//   TODO 2  Una funcion propia en db/12_modulo_salome.sql y su ruta aqui para usarla.
// Guia paso a paso: docs/tareas_salome.md
import express from 'express';
import { conUsuario } from '../db.js';
import { listar } from '../listado.js';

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
