# CLAUDE.md – Contexto del proyecto para asistentes de IA

Proyecto universitario de **Sistemas de Bases de Datos**: *RutasVenezuela*, plataforma web de rutas turísticas y
culturales de Venezuela. Equipo de dos personas: Daniel Agudelo y Salomé Alburjas. Lee el [README](README.md) primero.

## Pila tecnológica

PostgreSQL 19 (PL/pgSQL) · Node.js 24 + Express (`backend/`) · Angular 20 (`frontend/`). Todo corre en local.

## Estructura

- `db/NN_*.sql` scripts numerados; `db/ejecutar_scripts.ps1` (Windows) o `db/ejecutar_scripts.sh` (Mac/Linux) los corren en orden y
  recrean toda la base. `db/12_modulo_salome.sql` es el archivo de base de datos de Salomé.
- `backend/src/rutas/*.js` una ruta de la API por tema. `backend/src/listado.js` ofrece listados con paginado, búsqueda y orden.
  `backend/src/reportes.definiciones.js` define los 8 reportes.
- `frontend/src/app/paginas/*.ts` una pantalla por archivo. `frontend/src/app/compartido/tabla-paginada.ts` es la tabla reutilizable.
- `docs/` documentación. Lee `docs/decisiones_diseno.md` y `docs/matriz_permisos.md` antes de tocar la base de datos.

## Reglas de trabajo

1. **Responde en español, con palabras simples.** Quien te usa puede no saber programar: explica cada cambio y cada archivo.
2. **Trabaja solo en los archivos del módulo de quien te usa.** Salomé: `backend/src/rutas/territorio.js`,
   `frontend/src/app/paginas/territorio.ts`, `db/12_modulo_salome.sql`, y sus documentos en `docs/`. No edites los demás archivos
   sin avisar.
3. **No subas secretos**: nunca incluyas `.env` ni contraseñas en commits. `.env` ya está en `.gitignore`.
4. **Los commits van a nombre de la persona.** No agregues líneas `Co-Authored-By` ni menciones de IA en los mensajes de commit.
   Mensajes claros en español, un commit por tarea terminada.
5. **Reglas de la base de datos**: las reglas de negocio están en la base (constraints, triggers y roles). No las dupliques en la API:
   deja que los errores de PostgreSQL lleguen al navegador (ya se traducen en `backend/src/errores.js`).
6. **Datos de personas ficticios**: cédulas, RIF, correos y cuentas bancarias de prueba son inventados. Nunca reales.
7. **Antes de cerrar una tarea**: probar que `bash db/ejecutar_scripts.sh` (o el `.ps1`) corre sin errores, que la API arranca y que
   la pantalla funciona. Después, `git pull` antes de `git push`.

## Cómo ejecutar

Ver el README (pasos 3 a 5). Resumen: scripts de `db/` → `cd backend && npm install && npm start` →
`cd frontend && npm install && npm start` → http://localhost:4200.
