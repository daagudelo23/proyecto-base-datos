# Tareas de Salomé: módulo Territorio y Categorías + reportes

Estas tareas son tuyas y deben quedar a tu nombre. Trabaja con tu Claude (puedes pasarle el archivo `CLAUDE.md`, que ya le explica el
proyecto) y pídele siempre que **te explique** lo que hace. El día de la corrección tendrás que poder defenderlas.

## Paso 0: ejecutar la aplicación en tu computadora

Sigue el README (pasos 3, 4 y 5). Cuando entres a http://localhost:4200 con la cuenta **Institución** (`J-30011111-1`, contraseña `Demo1234`),
verás el menú **Territorio** y **Reportes**. Esa es la base sobre la que trabajas.

## Tarea S5: módulo Territorio y Categorías (tres capas)

Ya funcionan los listados con paginado, búsqueda y orden. Te falta:

| Capa | Archivo | Qué hacer |
|---|---|---|
| Base de datos | `db/12_modulo_salome.sql` | Escribir **una función propia**. Idea: `resumen_conservacion_por_estado()` (hay una plantilla comentada en el archivo). Después vuelve a ejecutar los scripts para probarla. |
| API | `backend/src/rutas/territorio.js` | Agregar crear (POST), editar (PUT) y borrar (DELETE) para **categorías** primero, y luego para estados. Usa como ejemplo `hitos.js` y `conUsuario`. Restringe con `requierePerfil('funcionario', 'admin')`. |
| Web | `frontend/src/app/paginas/territorio.ts` | Botones **Nuevo**, **Editar** y **Borrar** y un formulario sencillo. Muestra el mensaje de error si la base de datos rechaza algo (por ejemplo, renombrar una categoría que ya tiene hitos). |

Reglas de la base de datos que vas a ver funcionando (ya están hechas, no las repitas en la API):
- una categoría con hitos no se puede renombrar (RF-02);
- el nombre de un estado y de una categoría no se puede repetir;
- un estado nuevo debe tener al menos un municipio.

Mensaje de ejemplo para tu Claude:

> Lee CLAUDE.md y docs/tareas_salome.md. Quiero hacer la tarea S5 empezando por categorías: agregar en backend/src/rutas/territorio.js
> las rutas para crear, editar y borrar categorías (siguiendo el estilo de hitos.js) y en frontend/src/app/paginas/territorio.ts un formulario
> con los botones Nuevo, Editar y Borrar. Explícame cada cambio con palabras simples.

## Tarea S6: reportes REP-02, REP-04 y REP-05

Los 8 reportes ya funcionan con un visor general (filtros, cabecera con fecha y filtros aplicados, totales, botones PDF y Excel). Tu trabajo es dejar **tres**
exactamente como pide la **Entrega 1, sección 2.2 (estructura visual de cada reporte)**:

1. **REP-02** Estado de conservación de hitos.
2. **REP-04** Ranking de rutas por calidad y seguridad.
3. **REP-05** Desempeño de guías.

Para cada uno, compara con el diseño de la Entrega 1 y ajusta en `backend/src/reportes.definiciones.js`:
- los títulos y el orden de las columnas;
- los totales del pie (`totales`);
- los parámetros (filtros).

Y en el visor (`frontend/src/app/paginas/reporte-visor.ts`) mejora lo que haga falta (por ejemplo, un resumen arriba o un color por severidad).
Después, comprueba cada reporte con tu plan de pruebas y anota el resultado en `docs/resultados_pruebas.md`.

## Cómo avisar y subir

1. `Pull` antes de empezar.
2. Un commit por tarea terminada, con una nota clara. Ejemplo: "Agrega crear y borrar categorías".
3. **Avisa a Daniel antes de hacer Push**, para que él actualice su copia.

## Si algo no funciona

Mándale una captura a Daniel. Los errores más comunes están al final del README.
