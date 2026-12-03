# RutasVenezuela

Plataforma web de rutas turísticas y culturales de Venezuela. Segunda entrega del proyecto de
**Sistemas de Bases de Datos** (Universidad Católica Andrés Bello).

Equipo: Daniel Agudelo y Salomé Alburjas.

## Ambiente de desarrollo (único para todo el equipo)

| Componente | Herramienta |
|---|---|
| Sistema gestor de base de datos | **PostgreSQL 19** (lenguaje procedimental: PL/pgSQL) |
| Backend (API) | Node.js 24 + Express + `pg` |
| Frontend (aplicación web) | Angular 20 |
| Editor | Visual Studio Code |
| Control de versiones | Git + GitHub |

Todo corre **localmente**, en una sola computadora.

## Estructura del repositorio

```
db/          Scripts SQL numerados (se ejecutan en orden): tablas, triggers, seguridad, vistas,
             consultas y reportes, índices, datos de prueba. Incluye ejecutar_scripts.ps1 (Windows)
             y ejecutar_scripts.sh (Mac y Linux).
backend/     API REST (Node.js + Express). Se conecta a PostgreSQL con una cuenta sin privilegios
             y asume el rol de cada usuario (seguridad en la base de datos, no en la API).
frontend/    Aplicación web (Angular): inicio de sesión, hitos, rutas, reportes y territorio.
docs/        Decisiones de diseño, matriz de permisos, reparto de tareas y guías.
```

## Requisitos previos

1. **PostgreSQL 19** con *Command Line Tools* y pgAdmin 4 (postgresql.org/download).
   Anota la contraseña del usuario `postgres` y deja el puerto `5432`.
2. **Node.js 24 LTS** (nodejs.org). Incluye `npm`.
3. **Angular CLI 20** (una sola vez): `npm install -g @angular/cli@20`.
   En Windows, si PowerShell bloquea scripts: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
4. **Git**.

## Paso a paso para desplegar y ejecutar

### 1. Obtener el proyecto

```bash
git clone https://github.com/daagudelo23/proyecto-base-datos.git
cd proyecto-base-datos
```

### 2. Configurar la conexión

Copia `.env.example` como `.env` y escribe la contraseña de tu PostgreSQL en `PGPASSWORD`:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env
# Mac / Linux
cp .env.example .env
```

El archivo `.env` no se sube a GitHub. Las demás variables (`API_DB_USER`, `API_DB_PASSWORD`...) se dejan como vienen.

### 3. Crear la base de datos con todos sus datos

Windows (PowerShell, desde la carpeta del proyecto):

```powershell
# Solo la primera vez: crear la base vacía
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -c "CREATE DATABASE rutasvenezuela ENCODING 'UTF8'"
powershell -ExecutionPolicy Bypass -File db\ejecutar_scripts.ps1
```

Mac o Linux:

```bash
bash db/ejecutar_scripts.sh
```

Ejecuta en orden los scripts de `db/` (`01` a `12` y `99`). Tarda unos segundos y deja la base con datos en
las 42 tablas. Puede repetirse en cualquier momento: borra y recrea todo.

### 4. Iniciar la API (backend)

En una terminal:

```bash
cd backend
npm install
npm start
```

Debe mostrar `API de RutasVenezuela escuchando en http://localhost:3000`.
Comprobación: abrir `http://localhost:3000/api/salud` → `{"estado":"ok"}`.

### 5. Iniciar la aplicación web (frontend)

En **otra** terminal:

```bash
cd frontend
npm install
npm start
```

Abrir **http://localhost:4200** en el navegador.

Si Angular pregunta *"Would you like to share pseudonymous usage data...?"*, responder `N` y Enter.

PostgreSQL no hay que encenderlo: corre como servicio de Windows y arranca con el sistema. Las dos terminales (API y web)
deben quedar abiertas mientras se usa la aplicación.

## Cuentas de prueba

La contraseña de todas las cuentas de ejemplo es `Demo1234` (el administrador usa `Demo-admin-1`).

| Perfil | Identificador |
|---|---|
| Visitante | `V-12173461` |
| Guía | `RTN-2019-0107/LIC-VE-0107` |
| Comercio | `J-31000019-0` |
| Institución (funcionario) | `J-30011111-1` |
| Administrador del sistema | `admin` |

La pantalla de inicio de sesión tiene botones que rellenan estos datos.

## Qué incluye

- **Base de datos (`db/`)**: 42 tablas; integridad automatizada con *constraints*, *triggers* y procedimientos en PL/pgSQL;
  seguridad (5 roles, cuentas, privilegios y seguridad por filas); vistas; funciones de consulta (PN-01 a PN-13) y de
  reportes (REP-01 a REP-08); 115 índices; datos de prueba realistas de Venezuela.
- **API (`backend/`)**: inicio de sesión, registro de visitantes, reportes y territorio, más las operaciones **CRUD**
  (crear, consultar, modificar, eliminar) de hitos, rutas (constructor de itinerario), vías, paradas, recursos 3D,
  anclajes RA, actividades, servicios, experiencias, visitas, evaluaciones, recorridos, incidencias y credenciales.
  Un motor genérico (`backend/src/crud.js`) valida y arma las consultas; los permisos los aplica PostgreSQL.
- **Aplicación web (`frontend/`)**: formularios de alta/edición y botones Editar/Eliminar según el perfil; todas las tablas tienen **paginado, búsqueda y orden por columnas**. Los reportes
  se pueden exportar a **PDF** (diálogo de impresión) y a **Excel** (CSV).
- **Reportes**: nativos en la aplicación web (`/reportes`). Definidos en `backend/src/reportes.definiciones.js`.

## Seguridad

- Las contraseñas se guardan con hash (bcrypt). La API no usa el superusuario: se conecta como `app_backend` (sin
  privilegios) y, para cada petición, ejecuta `SET ROLE` con el rol del usuario y fija su id. PostgreSQL aplica entonces
  los privilegios por tabla y columna y la seguridad por filas (RLS).
- Matriz completa en [docs/matriz_permisos.md](docs/matriz_permisos.md).

## Documentación

- [docs/decisiones_diseno.md](docs/decisiones_diseno.md): correcciones del modelo y decisiones de diseño.
- [docs/matriz_permisos.md](docs/matriz_permisos.md): roles y privilegios.
- [docs/reparto_tareas.md](docs/reparto_tareas.md): reparto de tareas del equipo.

## Problemas frecuentes

| Síntoma | Qué hacer |
|---|---|
| La web dice "No hay conexión con el servidor" | La API no está encendida: ejecutar `npm start` en `backend/` |
| `password authentication failed` | La contraseña de `.env` (`PGPASSWORD`) no es la de tu PostgreSQL |
| La API no conecta como `app_backend` | Ejecutar de nuevo los scripts de `db/` (el script `03_seguridad.sql` crea esa cuenta) |
| El puerto 3000 o 4200 está ocupado | Cerrar el otro programa o cambiar `API_PORT` en `.env` |
