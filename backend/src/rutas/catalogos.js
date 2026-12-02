// Catalogos pequenos para llenar listas desplegables (filtros y formularios).
import express from 'express';
import { conUsuario } from '../db.js';

export const rutasCatalogos = express.Router();

rutasCatalogos.get('/estados', async (req, res, next) => {
  try {
    res.json(await conUsuario(req.usuario, async (c) =>
      (await c.query('SELECT id_estado, nombre_estado FROM estado ORDER BY nombre_estado')).rows));
  } catch (e) { next(e); }
});

rutasCatalogos.get('/categorias', async (req, res, next) => {
  try {
    res.json(await conUsuario(req.usuario, async (c) =>
      (await c.query('SELECT id_cat, nombre FROM categoria ORDER BY nombre')).rows));
  } catch (e) { next(e); }
});
