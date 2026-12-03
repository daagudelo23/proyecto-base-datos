# Autoría de los componentes (Entrega 2)

Este documento indica quién desarrolló cada parte del proyecto. Se actualiza a medida que se avanza.

## Daniel Agudelo (con apoyo de Claude como asistente de programación)

| Componente | Archivo(s) |
|---|---|
| Creación de las 42 tablas, constraints y claves | `db/01_crear_tablas.sql` |
| Triggers, procedimientos almacenados y funciones PL/pgSQL (integridad implícita y explícita) | `db/02_triggers.sql` |
| Seguridad: roles, cuentas, privilegios y seguridad por filas (RLS) | `db/03_seguridad.sql` |
| Vistas y funciones de consulta (PN-01 a PN-13) y de reportes (REP-01 a REP-08) | `db/04_vistas.sql`, `db/05_consultas.sql` |
| Índices | `db/06_indices.sql` |
| Datos de prueba | `db/07` a `db/11`, `db/99_post_carga.sql` |
| Scripts de ejecución | `db/ejecutar_scripts.ps1`, `db/ejecutar_scripts.sh` |
| API (autenticación, CRUD de todas las entidades, reportes) | `backend/src/` |
| Aplicación web (CRUD, tablas con paginado, orden y búsqueda, reportes con PDF/Excel) | `frontend/src/` |
| Reportes REP-01 a REP-08 (nativos en la web, definidos en `backend/src/reportes.definiciones.js`, visor `reporte-visor.ts`) | `backend/src/`, `frontend/src/` |
| Documentación | `README.md`, `docs/` |

## Salomé Alburjas

Su parte está en curso. Se completa con lo que ella desarrolle y suba con su cuenta de GitHub:

| Componente | Archivo(s) | Estado |
|---|---|---|
| Módulo Territorio y Categorías: función propia en la base de datos | `db/12_modulo_salome.sql` | Pendiente |
| Módulo Territorio y Categorías: API (crear, editar, borrar) | `backend/src/rutas/territorio.js` | Pendiente |
| Módulo Territorio y Categorías: pantalla web | `frontend/src/app/paginas/territorio.ts` | Pendiente |
| Ajuste de los reportes REP-02, REP-04 y REP-05 | `backend/src/reportes.definiciones.js`, `reporte-visor.ts` | Pendiente |
| Datos de prueba de su módulo | `db/` (script nuevo) | Pendiente |
| Plan de pruebas | `docs/plan_de_pruebas.md` | Pendiente |

La autoría detallada de cada commit puede verificarse en el historial del repositorio de GitHub.
