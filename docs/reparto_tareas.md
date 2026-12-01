# Reparto de tareas – RutasVenezuela (2ª entrega)

Cada integrante responde por sus tareas: debe poder explicarlas y defenderlas el día de la corrección.
Quien reciba ayuda de otra persona (un amigo, una herramienta de IA) debe dejarlo escrito en `docs/autoria.md`.

## Ya hecho (Daniel Agudelo)

- Base de datos completa: 42 tablas, integridad (constraints y triggers), seguridad, vistas, consultas, reportes e índices.
- Datos de prueba en todas las tablas.
- Scripts para reconstruir la base (`db/ejecutar_scripts.ps1` en Windows, `db/ejecutar_scripts.sh` en Mac).

## Salomé Alburjas

Todo en sus propios archivos, para no chocar con los de Daniel.

| # | Tarea | Archivo | Cuándo |
|---|---|---|---|
| S1 | Plan de pruebas: qué se debe probar y qué debe pasar, en frases simples | `docs/plan_de_pruebas.md` | Hoy |
| S2 | Crear su base de datos local y comprobar que funciona (seguir `docs/notas_para_mac.md`) | (sin archivo) | Hoy |
| S3 | Documento de autoría: qué hizo cada integrante y quién la ayudó | `docs/autoria.md` | Mañana |
| S4 | Datos adicionales reales: 15 a 20 hitos de estados que tienen pocos (Apure, Cojedes, Guárico, Portuguesa...) siguiendo el patrón de `db/07_datos_territorio_hitos.sql` | `db/12_datos_adicionales.sql` | Mañana |
| S5 | **Su módulo, en todas las capas: Territorio y Categorías.** Base de datos (una función propia), API (listar, crear, editar y borrar estados, municipios, parroquias y categorías) y pantalla web con tabla paginada, búsqueda y orden | `backend/src/modulos/territorio/`, `frontend/src/app/territorio/`, `db/modulos/salome_*.sql` | Cuando Daniel deje lista la base de la API |
| S6 | Reporte REP-02 (estado de conservación de hitos) en la pantalla web | dentro de su módulo | Después de S5 |
| S7 | Ejecutar el plan de pruebas contra la aplicación y anotar resultados | `docs/resultados_pruebas.md` | Al final |

## Daniel Agudelo (con apoyo de IA)

| # | Tarea | Cuándo |
|---|---|---|
| D1 | Base de la API: conexión, inicio de sesión, roles | Hoy y mañana |
| D2 | Base de la web: estructura, inicio de sesión, tabla reutilizable con paginado, búsqueda y orden | Hoy y mañana |
| D3 | Módulos: hitos, rutas, incidencias, credenciales y experiencias | Después de D1 y D2 |
| D4 | Reportes REP-01 y REP-03 a REP-08 en la web | Después de D3 |
| D5 | README con el paso a paso de despliegue | Al final |

## Reglas

- Pull antes de empezar y Push al terminar cada tarea; avisar a Daniel antes de cada Push.
- Cada tarea terminada lleva su propio commit, con una nota clara.
- Nadie edita los archivos del otro sin avisar.
