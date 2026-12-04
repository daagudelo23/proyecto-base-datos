# Plan de pruebas · Módulo Territorio y Categorías y reportes REP-02, REP-04 y REP-05

(Autor: Salome Alburjas)

Fecha de las pruebas: 3 de diciembre de 2026. Base de datos: PostgreSQL 19, recreada con `db/ejecutar_scripts.sh`.
Cuentas: Institución `J-30011111-1`, visitante `V-12173461` (clave `Demo1234`), administrador `admin`.

Estados: **OK** = probado y pasó · **Falla** = probado y no pasó · **Pendiente manual** = hay que hacerlo a mano en el navegador.

**Cómo se probó cada capa**
- **BD / Scripts:** `psql` y `bash db/ejecutar_scripts.sh`.
- **API:** `curl` y llamadas HTTP contra la API iniciada con `npm start` (en el puerto 3001, porque el 3000 estaba ocupado por otra copia de la API).
- **Web y Reporte (pantalla):** el build de Angular manejado con Chrome sin ventana (protocolo de depuración). Esas pruebas hacen clic en
  los botones reales y leen lo que sale en pantalla.
- **PDF:** el botón [PDF] abre el diálogo de impresión del navegador (`window.print()`); la prueba generó el PDF con la impresión de Chrome.
- **Excel:** el botón [Excel] baja un archivo **CSV** separado por punto y coma (así estaba hecho el visor y no se agregaron librerías);
  Excel lo abre directamente. No es un `.xlsx`.

| ID | Capa | Qué se prueba | Pasos o datos | Resultado esperado | Resultado obtenido | Estado |
|---|---|---|---|---|---|---|
| PT-01 | Scripts | La base carga completa desde cero | `bash db/ejecutar_scripts.sh` antes de cambiar nada | Termina sin errores | `Listo: 13 scripts ejecutados` | OK |
| PT-02 | Scripts | Los scripts se pueden repetir | Ejecutar `db/ejecutar_scripts.sh` dos veces seguidas con los cambios | Las dos terminan sin errores y el `13_` entra solo | Dos corridas con `Listo: 14 scripts ejecutados` (incluye `13_datos_modulo_salome.sql`) | OK |
| PT-03 | Scripts | El `.ps1` también carga el script 13 | Revisar cómo lista los archivos | Toma todos los `NN_*.sql` en orden | Usa el filtro `^\d\d_` y orden por nombre: incluye el 13 (no se pudo ejecutar: es de Windows) | OK |
| PT-04 | BD | Función sin parámetro | `SELECT * FROM resumen_conservacion_por_estado();` | Una fila por estado, también los que no tienen hitos | 24 filas; Apure/Cojedes/Delta Amacuro/La Guaira ya con hitos nuevos; estados sin hitos con ceros y 0 % | OK |
| PT-05 | BD | Función con un estado | `SELECT * FROM resumen_conservacion_por_estado(3);` | Solo Apure | 1 fila: Apure, 2 hitos, 1 disponible, 1 clausurado, 50.0 % | OK |
| PT-06 | BD | Los totales coinciden con una consulta de control | Suma de `total_hitos` y de `disponibles` contra `count(*)` de `hito` | Iguales | 80 = 80 y 73 = 73 | OK |
| PT-07 | BD | Permiso de `rol_funcionario` | `BEGIN; SET LOCAL ROLE rol_funcionario; SELECT ...; ROLLBACK;` | Funciona | Devolvió las 24 filas | OK |
| PT-08 | BD | Permiso de `rol_visitante` | `BEGIN; SET LOCAL ROLE rol_visitante; SELECT ...; ROLLBACK;` | `permission denied` | `ERROR: permission denied for function resumen_conservacion_por_estado` | OK |
| PT-09 | API | Crear categoría | `POST /api/territorio/categorias` `{"nombre":"Prueba API"}` (Institución) | 201 y la categoría | 201 `{"id_cat":16,"nombre":"Prueba API"}` | OK |
| PT-10 | API | Editar categoría sin uso | `PUT /api/territorio/categorias/16` con otro nombre | 200 | 200, nombre cambiado | OK |
| PT-11 | API | Borrar categoría sin uso | `DELETE /api/territorio/categorias/16` | 200 | 200 `{"ok":true}` | OK |
| PT-12 | API | Crear estado con su primer municipio | `POST /api/territorio/estados` `{"nombre_estado":"Estado Prueba","nombre_municipio":"Municipio Prueba"}` | 201 (los dos INSERT en una transacción) | 201 `{"id_estado":25,...}` | OK |
| PT-13 | API | Editar estado | `PUT /api/territorio/estados/25` | 200 | 200, nombre cambiado | OK |
| PT-14 | API | Borrar un estado (caso exitoso) | Un estado siempre tiene municipios (RR-01) y la clave foránea impide borrarlo con ellos | — | **No se puede probar el éxito:** todo estado tiene municipios, así que el borrado siempre se rechaza (ver PT-21). Es una consecuencia de las reglas de la base | OK (limitación) |
| PT-15 | API | RF-02: renombrar categoría con hitos | `PUT /api/territorio/categorias/1` `{"nombre":"Otro nombre"}` | 422 con el mensaje del trigger | 422 `RF-02: la categoria Histórico tiene hitos o rutas asociados y no puede renombrarse` | OK |
| PT-16 | API | Categoría con nombre repetido | `POST` con `"Natural"` | 409 | 409 `Ya existe una categoría con ese nombre.` | OK |
| PT-17 | API | Estado con nombre repetido al crear | `POST` con `"Zulia"` | 409 | 409 `Ya existe un estado con ese nombre.` | OK |
| PT-18 | API | Estado con nombre repetido al renombrar | `PUT` con `"Zulia"` | 409 | 409 `Ya existe un estado con ese nombre.` | OK |
| PT-19 | API | RR-01: estado sin municipio (error en el COMMIT) | `POST /api/territorio/estados` `{"nombre_estado":"Estado Sin Municipio"}` | 422 con el mensaje de RR-01; se hace ROLLBACK y no queda el estado | 422 `RR-01: el estado 27 debe tener al menos un municipio`; la base no guardó el estado | OK |
| PT-20 | API | Categoría sin nombre | `POST` con `{}` | 400 (NOT NULL de la base) | 400 `Falta un dato obligatorio: nombre` | OK |
| PT-21 | API | Borrar un estado con municipios | `DELETE /api/territorio/estados/24` | 409 | 409 `No se puede borrar el estado porque tiene municipios.` | OK |
| PT-22 | API | Borrar una categoría en uso | `DELETE /api/territorio/categorias/2` | 409 | 409 `No se puede borrar la categoría porque está asignada a hitos.` | OK |
| PT-23 | API | Borrar algo que no existe | `DELETE /api/territorio/categorias/99999` | 404 | 404 `No existe esa categoría.` | OK |
| PT-24 | API | Resumen de conservación (Institución) | `GET /api/territorio/resumen-conservacion` | 200, una fila por estado | 200, `total: 25` (24 + el estado de la prueba PT-12) | OK |
| PT-25 | API | Resumen filtrado por estado | `GET ...?id_estado=3` | 200, una fila | 200, Apure | OK |
| PT-26 | API | Resumen como Admin | Con la cuenta `admin` | 200 | 200, 25 filas | OK |
| PT-27 | API | El visitante no puede escribir | `POST` categoría, `PUT` estado y `DELETE` categoría con el token del visitante | 403 | 403 `No tienes permiso para esta operación.` en las tres | OK |
| PT-28 | API | El visitante no ve el resumen | `GET /api/territorio/resumen-conservacion` con el token del visitante | 403 | 403 | OK |
| PT-29 | API | Sin sesión | Llamar sin token | 401 | 401 `Debes iniciar sesión.` | OK |
| PT-30 | API | Los listados existentes siguen igual | `GET /api/territorio/estados?size=1` como visitante | 200 | 200 con 1 fila | OK |
| PT-31 | Reporte | REP-02 con y sin filtros (datos) | `GET /api/reportes/rep-02?export=1` sin filtros, con estado operativo, estado federal y categoría | Datos y totales correctos | 80 filas; 3 en restauración; 2 en Apure; 5 de Ecoturismo | OK |
| PT-32 | Reporte | REP-02: totales contra SQL de control | Suma de incidencias activas y cantidad de hitos | Iguales | 80 hitos y 4 incidencias, igual que `count(*)` y `sum(incidencias_activas)` de `v_hito_ficha` | OK |
| PT-33 | Reporte | REP-02: nivel de conservación | Contar por nivel con la función | Crítico = cerrados, Deficiente = clausurados, etc. | Crítico 2, Deficiente 2, Regular 5, Excelente 71 (cuadra con los estados operativos y las incidencias) | OK |
| PT-34 | Reporte | REP-04 con y sin filtros (datos) | Sin filtros, categoría 4, estado 10, municipio `libertador`, mínimo 2 evaluaciones | Datos correctos; el municipio es un filtro nuevo | 12, 1, 4, 5 y 9 filas | OK |
| PT-35 | Reporte | REP-04: total contra SQL de control | Promedios ponderados y suma de evaluaciones | Iguales a un cálculo directo sobre `evaluacion_exp` | Total general 4.00 · 3.12 · 25; el control directo da 4.00 · 3.12 · 25 | OK |
| PT-36 | Reporte | REP-05 con y sin filtros (datos) | Sin filtros, zona `Mérida`, idioma `Inglés`, especialidad `histor` | Datos correctos | 12, 2, 11 y 3 filas | OK |
| PT-37 | Reporte | REP-05: totales contra SQL de control | Tarifa promedio, rutas, experiencias | Iguales | 8.13 · 12 · 8; el control da 8.13 · 12 (`ruta_fija`) · 8 | OK |
| PT-38 | Reporte | Pantalla: cabecera de REP-02, REP-04 y REP-05 | Abrir cada reporte | Título `REP-0X: ...`, fecha de emisión y filtros aplicados | Los tres muestran su cabecera; con filtro el texto lo incluye (por ejemplo `Municipio de origen: libertador`) | OK |
| PT-39 | Reporte | Pantalla: pie con página y botones | Mirar el pie de cada reporte | `Página X de Y` y botones PDF y Excel | `Página 1 de 8` (REP-02) y `1 de 2` (REP-04, REP-05); botones PDF y Excel | OK |
| PT-40 | Reporte | Pantalla: fila TOTAL GENERAL | Pie de la tabla | REP-02: cantidad de hitos e incidencias. REP-04: promedios ponderados y evaluaciones. REP-05: tarifa, rutas, experiencias y calificación | REP-02 `TOTAL GENERAL · 80 hitos … 4`; REP-04 `4,00 · 3,12 · 25`; REP-05 `8,13 · 12 · 8 · 3,90 · 2,55` | OK |
| PT-41 | Reporte | Columnas en el orden de la Entrega 1 | Leer las cabeceras de la tabla | Orden pedido | REP-02: Hito · Estado · Municipio · Estado operativo · Categoría · Incidencias activas · Días en estado actual · Nivel de conservación. REP-04: Posición · Ruta · Municipio de origen (`Estado (Municipio)`) · Promedio de calificación · Promedio de seguridad percibida · Nº de evaluaciones. REP-05: Posición · Guía (RTN / licencia) · Acreditación · Años de trayectoria · Tarifa por hora · Rutas dirigidas · Experiencias · Calificación promedio · Puntaje de reputación | OK |
| PT-42 | Reporte | Nota con la regla del nivel de conservación | Pie de REP-02 | Texto de la regla | Se muestra la regla de los cuatro niveles (también en la versión para imprimir) | OK |
| PT-43 | Reporte | [PDF] de REP-02, REP-04 y REP-05, sin y con filtros | Clic en PDF y generar con la impresión de Chrome | Archivo que empieza con `%PDF` y no está vacío | Los 6 PDF empiezan con `%PDF` y pesan entre 155 y 392 KB | OK |
| PT-44 | Reporte | [Excel] (CSV) de REP-02, REP-04 y REP-05, sin y con filtros | Clic en Excel | Archivo con encabezado, filas y la fila TOTAL GENERAL | Los 5 archivos probados traen sus filas y terminan en `TOTAL GENERAL` (REP-02 sin filtros: 82 líneas) | OK |
| PT-45 | Reporte | El Excel es un `.xlsx` real | — | — | **No se cumple:** el visor exporta CSV y no se pueden agregar librerías. Excel lo abre sin problema | Falla (diferencia con el enunciado) |
| PT-46 | Web | Botones Nuevo, Editar y Borrar visibles para Institución | Entrar como Institución y abrir Territorio | Se ven | Se ven en estados y en categorías | OK |
| PT-47 | Web | Crear categoría | Categorías → + Nuevo → nombre → Guardar | Mensaje de éxito y aparece en la lista | Apareció en la lista | OK |
| PT-48 | Web | Editar categoría | Editar → cambiar nombre → Guardar | Se guarda | El nombre cambió en la lista | OK |
| PT-49 | Web | Borrar categoría nueva | Borrar → aceptar | Desaparece | Desapareció | OK |
| PT-50 | Web | RF-02 en pantalla | Editar «Histórico» y cambiar el nombre | Mensaje RF-02 dentro del formulario | `RF-02: la categoria Histórico tiene hitos o rutas asociados y no puede renombrarse` | OK |
| PT-51 | Web | Categoría repetida en pantalla | + Nuevo con «Natural» | Mensaje de nombre repetido | `Ya existe una categoría con ese nombre.` | OK |
| PT-52 | Web | Borrar categoría en uso en pantalla | Borrar «Natural» | Mensaje de la clave foránea | `No se puede borrar la categoría porque está asignada a hitos.` | OK |
| PT-53 | Web | Estado sin municipio en pantalla | Estados → + Nuevo, solo el nombre del estado | Mensaje RR-01 | `RR-01: el estado 28 debe tener al menos un municipio` | OK |
| PT-54 | Web | Estado con su primer municipio | Nombre del estado y del municipio → Guardar | Aparece en la lista | Apareció | OK |
| PT-55 | Web | Renombrar estado con un nombre repetido | Editar con «Zulia» | Mensaje | `Ya existe un estado con ese nombre.` | OK |
| PT-56 | Web | Borrar estado con municipios | Borrar el estado | Mensaje | `No se puede borrar el estado porque tiene municipios.` | OK |
| PT-57 | Web | Tabla de resumen de conservación | Pestaña «Resumen de conservación por estado» | Todos los estados | Mostró la tabla; en esa corrida eran 26 filas = 24 estados + 2 estados de prueba creados antes. Con la base limpia son 24 (PT-04) | OK |
| PT-58 | Web | El visitante no ve los botones | Entrar como visitante y abrir Territorio | Sin Nuevo, Editar, Borrar ni Resumen | Ninguno de los cuatro aparece | OK |
| PT-59 | Scripts | Limpieza final | Volver a ejecutar `db/ejecutar_scripts.sh` al terminar | La base queda sin lo creado en las pruebas | 24 estados, 15 categorías y 80 hitos | OK |
| PT-60 | Web | Compilación del frontend | `npm run build` en `frontend/` | Sin errores | Compila; quedan avisos de `??` que ya existían en `crud-pagina.ts` | OK |
| PT-61 | Web | Pruebas automáticas (`npm test`) y lint | — | — | El proyecto no tiene archivos de prueba (`*.spec.ts`) ni script de lint: no se ejecutaron | Pendiente manual |

## Pruebas que hay que hacer a mano en el navegador

Entrar a http://localhost:4200 (con la API y la web iniciadas como dice el README). Si la API ya estaba encendida antes de
estos cambios, hay que detenerla y volver a iniciarla.

| ID | Capa | Qué se prueba | Pasos o datos | Resultado esperado | Resultado obtenido | Estado |
|---|---|---|---|---|---|---|
| PT-62 | Web | Botón **Nuevo** de categorías | Institución → Territorio → Categorías → «+ Nuevo» → escribir un nombre → Guardar | Se cierra el formulario, sale «Guardado.» y la categoría aparece en la lista | | Pendiente manual |
| PT-63 | Web | Botón **Editar** de categorías | En la categoría nueva, «Editar» → cambiar el nombre → Guardar | Sale «Cambios guardados.» y la lista muestra el nombre nuevo | | Pendiente manual |
| PT-64 | Web | Botón **Borrar** de categorías | «Borrar» en la categoría nueva → Aceptar en la confirmación | Sale «Eliminado.» y desaparece | | Pendiente manual |
| PT-65 | Web | Mensaje RF-02 visible | «Editar» en «Histórico» → otro nombre → Guardar | El formulario sigue abierto y se ve en rojo el mensaje que empieza con `RF-02:` | | Pendiente manual |
| PT-66 | Web | Mensaje de categoría repetida | «+ Nuevo» con el nombre «Natural» | Se ve «Ya existe una categoría con ese nombre.» | | Pendiente manual |
| PT-67 | Web | Mensaje al borrar una categoría en uso | «Borrar» en «Natural» → Aceptar | Se ve en rojo «No se puede borrar la categoría porque está asignada a hitos.» | | Pendiente manual |
| PT-68 | Web | Categoría sin usar se borra | Borrar «Turismo comunitario» (no tiene hitos ni rutas) | Desaparece. Se recupera volviendo a ejecutar los scripts de `db/` | | Pendiente manual |
| PT-69 | Web | Estado nuevo con su primer municipio | Estados → «+ Nuevo» → estado y municipio → Guardar | Aparece en la lista con 1 municipio | | Pendiente manual |
| PT-70 | Web | Mensaje RR-01 | «+ Nuevo» con solo el nombre del estado | Se ve el mensaje que empieza con `RR-01:` y el estado no aparece en la lista | | Pendiente manual |
| PT-71 | Web | Mensaje de estado repetido | «Editar» un estado y ponerle el nombre de otro | Se ve «Ya existe un estado con ese nombre.» | | Pendiente manual |
| PT-72 | Web | Mensaje al borrar un estado con municipios | «Borrar» cualquier estado → Aceptar | Se ve «No se puede borrar el estado porque tiene municipios.» | | Pendiente manual |
| PT-73 | Web | Resumen de conservación | Pestaña «Resumen de conservación por estado»; elegir un estado en la lista | 24 filas; con el filtro, una sola | | Pendiente manual |
| PT-74 | Web | Visitante | Cerrar sesión y entrar como `V-12173461` → Territorio | No hay botones Nuevo, Editar ni Borrar, ni pestaña de resumen | | Pendiente manual |
| PT-75 | Reporte | [PDF] a la vista | REP-02, REP-04 y REP-05 → PDF → «Guardar como PDF» | Se ve la cabecera, la tabla, la fila TOTAL GENERAL, la nota y el número de página al pie de cada hoja | | Pendiente manual |
| PT-76 | Reporte | [Excel] en Excel | Botón Excel y abrir el archivo en Excel | Tildes bien, columnas separadas y la fila TOTAL GENERAL al final | | Pendiente manual |
