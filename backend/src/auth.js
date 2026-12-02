// Autenticacion: inicio de sesion, registro de visitantes y control de acceso por perfil.
import express from 'express';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import { config } from './config.js';
import { pool } from './db.js';
import { ErrorHttp } from './errores.js';

export const rutasAuth = express.Router();

function firmar(usuario) {
  return jwt.sign({ id: usuario.id, perfil: usuario.perfil, ident: usuario.ident },
    config.jwtSecreto, { expiresIn: `${config.jwtHoras}h` });
}

// El administrador del sistema es una cuenta de PostgreSQL (u_admin): si puede conectarse, es valido.
async function loginAdmin(clave) {
  const cliente = new pg.Client({ ...config.bd, user: config.cuentaAdmin, password: clave });
  try {
    await cliente.connect();
    return true;
  } catch {
    return false;
  } finally {
    await cliente.end().catch(() => {});
  }
}

// POST /api/auth/login  { identificador, clave }
rutasAuth.post('/login', async (req, res, next) => {
  try {
    const { identificador, clave } = req.body || {};
    if (!identificador || !clave) throw new ErrorHttp(400, 'Escribe tu identificador y tu contraseña.');

    let usuario = null;
    if (String(identificador).toLowerCase() === 'admin') {
      if (await loginAdmin(clave)) usuario = { id: 0, perfil: 'admin', ident: 'admin' };
    } else {
      const r = await pool.query('SELECT id_usuario, perfil FROM autenticar_usuario($1, $2)', [identificador, clave]);
      if (r.rowCount === 1) usuario = { id: r.rows[0].id_usuario, perfil: r.rows[0].perfil, ident: identificador };
    }
    if (!usuario) throw new ErrorHttp(401, 'Identificador o contraseña incorrectos.');
    res.json({ token: firmar(usuario), usuario });
  } catch (e) { next(e); }
});

// POST /api/auth/registro  (auto-registro de un visitante)
rutasAuth.post('/registro', async (req, res, next) => {
  try {
    const b = req.body || {};
    const r = await pool.query(
      'SELECT registrar_visitante($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS id',
      [b.identificador, b.correo, b.clave, b.tipoDocumento, b.nombres, b.apellidos,
       b.pais, b.idioma, b.telefonoEmergencia, b.grupoSanguineo]);
    const usuario = { id: r.rows[0].id, perfil: 'visitante', ident: b.identificador };
    res.status(201).json({ token: firmar(usuario), usuario });
  } catch (e) { next(e); }
});

// Middleware: exige un token valido y deja el usuario en req.usuario
export function requiereAuth(req, res, next) {
  const cabecera = req.headers.authorization || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) return next(new ErrorHttp(401, 'Debes iniciar sesión.'));
  try {
    const datos = jwt.verify(token, config.jwtSecreto);
    req.usuario = { id: datos.id, perfil: datos.perfil, ident: datos.ident };
    next();
  } catch {
    next(new ErrorHttp(401, 'Tu sesión expiró. Vuelve a iniciar sesión.'));
  }
}

// Middleware: exige que el usuario tenga uno de los perfiles indicados
export function requierePerfil(...perfiles) {
  return (req, res, next) =>
    perfiles.includes(req.usuario.perfil) ? next() : next(new ErrorHttp(403, 'No tienes permiso para esta operación.'));
}
