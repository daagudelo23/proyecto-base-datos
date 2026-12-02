// Configuracion de la API. Lee el archivo .env de la raiz del proyecto.
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(aqui, '..', '..', '.env') });

export const config = {
  puerto: Number(process.env.API_PORT || 3000),
  jwtSecreto: process.env.JWT_SECRET || 'secreto-solo-para-desarrollo-local',
  jwtHoras: Number(process.env.JWT_HORAS || 8),
  bd: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'rutasvenezuela',
    // La API NO usa el superusuario: se conecta con la cuenta de servicio app_backend
    // (sin privilegios propios) y asume el rol del usuario con SET ROLE.
    user: process.env.API_DB_USER || 'app_backend',
    password: process.env.API_DB_PASSWORD || 'app_backend_demo',
  },
  // El administrador del sistema se autentica con su cuenta de PostgreSQL (u_admin)
  cuentaAdmin: process.env.ADMIN_DB_USER || 'u_admin',
};
