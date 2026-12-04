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

Módulo Territorio y Categorías y reportes REP-02, REP-04 y REP-05 (Entrega 2).

| Componente | Archivo(s) | Estado |
|---|---|---|
| Función propia en PL/pgSQL `resumen_conservacion_por_estado(p_id_estado)`: una fila por estado (con `LEFT JOIN`, incluye los estados sin hitos), conteos con `FILTER` y porcentaje disponible; ejecutable solo por `rol_admin` y `rol_funcionario` | `db/12_modulo_salome.sql` | Hecho |
| API: crear, editar y borrar categorías y estados (el estado se crea con su primer municipio en la misma transacción), y ruta del resumen de conservación; solo Institución y Admin | `backend/src/rutas/territorio.js` | Hecho |
| Mensajes en español para las restricciones del módulo (`uq_estado_nombre`, `uq_categoria_nombre`, `fk_municipio_estado`, `fk_clasif_hito_cat`, `fk_clasif_ruta_cat`) | `backend/src/errores.js` (archivo compartido: se agregó una tabla de mensajes) | Hecho |
| Pantalla: botones Nuevo, Editar y Borrar para categorías y estados, mensajes de la base de datos y sección «Resumen de conservación por estado» | `frontend/src/app/paginas/territorio.ts` | Hecho |
| Reportes REP-02 (municipio, categoría, nivel de conservación y regla al pie), REP-04 (filtro por municipio de origen, columna `Estado (Municipio)` y promedios ponderados) y REP-05 (posición, guía por RTN y licencia, totales) | `backend/src/reportes.definiciones.js`, `db/05_consultas.sql` (solo `rep_conservacion_hitos`, `rep_ranking_rutas` y `rep_desempeno_guias`) | Hecho |
| Visor de reportes: título `REP-0X: ...`, fila TOTAL GENERAL, nota al pie, botones al pie, número de página al imprimir y fila de totales en el CSV | `frontend/src/app/paginas/reporte-visor.ts`; apoyo en `backend/src/rutas/reportes.js` y `frontend/src/app/compartido/tabla-paginada.ts` (archivos compartidos, cambios pequeños) | Hecho |
| Datos de prueba: 4 categorías nuevas (una sin usar), municipios y parroquias reales en Delta Amacuro, La Guaira, Apure y Cojedes, y 8 hitos que cubren los 4 estados operativos | `db/13_datos_modulo_salome.sql` | Hecho |
| Plan de pruebas con los resultados reales y las pruebas manuales pendientes | `docs/plan_de_pruebas.md` | Hecho (pruebas manuales por completar) |

La autoría detallada de cada commit puede verificarse en el historial del repositorio de GitHub.
