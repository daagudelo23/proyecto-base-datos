// Acceso a datos: pool de conexiones y ejecucion de consultas como un usuario/rol concreto.
import pg from 'pg';
import { config } from './config.js';

// Fechas y marcas de tiempo se entregan como texto (AAAA-MM-DD, AAAA-MM-DD HH:MM:SS), sin convertir a Date:
// asi no se desplaza el dia por la zona horaria.
pg.types.setTypeParser(1082, (v) => v); // DATE
pg.types.setTypeParser(1114, (v) => v); // TIMESTAMP

export const pool = new pg.Pool({ ...config.bd, max: 10 });

// Perfil de la aplicacion -> rol de PostgreSQL (lista blanca: nunca se arma con texto del usuario)
const ROLES = {
  visitante: 'rol_visitante',
  guia: 'rol_guia',
  comercio: 'rol_comercio',
  funcionario: 'rol_funcionario',
  admin: 'rol_admin',
};

/**
 * Ejecuta fn(client) dentro de una transaccion con el rol y el usuario de la sesion:
 *   SET LOCAL ROLE rol_xxx  +  app.id_usuario = <id>
 * A partir de ahi PostgreSQL aplica privilegios y seguridad por filas (RLS).
 * Las reglas "al menos uno" se validan al COMMIT; si fallan, se lanza el error.
 */
export async function conUsuario(usuario, fn) {
  const rol = ROLES[usuario.perfil];
  if (!rol) throw new Error('Perfil desconocido');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL ROLE ${rol}`);
    await client.query("SELECT set_config('app.id_usuario', $1, true)", [String(usuario.id)]);
    const resultado = await fn(client);
    await client.query('COMMIT');
    return resultado;
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch { /* la conexion ya estaba cerrada */ }
    throw e;
  } finally {
    client.release();
  }
}
