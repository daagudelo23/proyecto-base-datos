# Decisiones de diseño – RutasVenezuela (2ª entrega)

La profesora devolvió el ERE de la 1ª entrega con correcciones (naranja = corregir,
amarillo = revisar) y indicó que no había tiempo de reelaborar el diagrama.
Por eso las correcciones se aplicaron **directamente en el esquema físico**
(`db/01_crear_tablas.sql`). Este documento registra cada corrección y cómo se resolvió.

## Correcciones de la profesora y su resolución

| Módulo | Observación | Resolución en el esquema |
|---|---|---|
| 1 | "¿Por qué no separar Ubicación? Se puede generalizar" | Nueva tabla `ubicacion` (latitud, longitud, elevación) usada por `hito`, `parada_transporte`, `pto_anclaje` y los extremos de `via`. Sin UNIQUE: coordenadas repetidas siguen siendo válidas. |
| 1 | "Las rutas también tienen categoría" | Nueva tabla `clasifica_ruta` (Ruta–Categoría, N:M), junto a `clasifica_hito`. |
| 2 | TramoRuta (1,1) | `tramo_ruta` depende de la ruta (PK `id_ruta, nro_tramo`); la vía puede repetirse en varios tramos. |
| 2 | Especialización de Incidencia (d/o) | `incidencia_hito` / `incidencia_via`, exclusividad y totalidad por trigger (RR-36). |
| 2 | "¿Y la relación con USR?" | `incidencia.id_usuario_genera` → `usuario`. También `id_inst_verifica` e `id_inst_cierra` → `institucion`. |
| 3 | Servicio: "código, ¿de acuerdo?" | `servicio.codigo` es clave alterna (UNIQUE) y la PK es `id_servicio`. |
| 3 | Servicio_ruta "Atts" | Deja de ser entidad: pasa a ser la **relación** `servicio_ruta (id_servicio, id_ruta)`. |
| 3 | Ruta "débil de ?" | Ruta es débil del municipio de origen: `UNIQUE (nombre_ruta, id_estado_origen, nombre_municipio_origen)`; se añade destino (E.4). |
| 3 | Itinerario "débil de ?, atts?" | `item_itinerario`: débil de Ruta, con `nro_orden`; cada elemento es hito **o** parada (CHECK). |
| 3 | "Ruta con parada? Ruta con vía?" | Parada vía `item_itinerario.cod_parada`; vía por `tramo_ruta.id_via`. |
| 3 | Experiencia "¿con comercio?" | `experiencia.id_comercio` → `comercio`. Cupo mínimo y máximo (A.11). |
| 4 | "¿Quién es la superclase?" | **Usuario** es la superclase; `visitante`, `guia`, `comercio`, `institucion` comparten `id_usuario`. Disjunta y total (RR-39) por trigger. |
| 4 | Visitante "¿clave?" | Clave `id_usuario`; el documento (cédula/pasaporte) es `usuario.identificador_acceso` (UNIQUE) y `visitante.tipo_documento`. |
| 4 | Guía "compuesta" | `UNIQUE (nrtn, licencia)` (RR-40). |
| 4 | Credencial "con hito, servicio, comercio?" | `credencial` apunta a hito **o** servicio (CHECK) y a un usuario validador (comercio o guía, por trigger). |
| 5 | Especialización de Evaluacion_exp | `evaluacion_exp` con `tipo_evaluacion`: visita a hito **o** recorrido de ruta (CHECK). |
| 5 | visita_hito "Atts?" | `visita_hito` con `fecha_hora_paso` y `verificada`; se añade `recorrido_realizado` para las rutas (D.8). |

Observaciones en amarillo (revisar): se verificaron cardinalidades y relaciones de Parada,
Incidencia, Credencial, Experiencia, Hito, Parroquia y Municipio; no requirieron cambios
adicionales salvo los listados arriba.

## Decisiones propias (a justificar ante la profesora)

1. **Claves sustitutas** (`id_hito`, `id_ruta`, `id_servicio`, `id_experiencia`...). Las claves naturales
   de la Entrega 1 se conservan como `UNIQUE`, así las reglas (RR-07, B.3, B.4...) siguen vigentes
   y las llaves foráneas dejan de ser de 4 columnas.
2. **Territorio sin cambios:** `estado`, `municipio` y `parroquia` mantienen sus claves compuestas.
3. **`estado` ahora tiene `nombre_estado`** (B.11 lo exigía; la Entrega 1 solo listaba `IDestado`).
4. **Atributos que faltaban** respecto al enunciado: azimut del anclaje; frecuencia, aforo y equipamiento de
   las paradas; actividades culturales (`actividad_cultural`); modalidades de desplazamiento; cupo mínimo/máximo.
5. **Horarios como `TIME`** (`hora_apertura`, `hora_cierre`) en lugar de texto, para poder validar el canje (D.6).
6. **Contraseñas:** `usuario.clave_hash` guarda un hash, nunca texto plano.
7. **Atributos multivaluados** del guía (`idiomas`, `especialidades`) en tablas aparte.
8. **`hito.fecha_estado_operativo`**: desde cuándo está el hito en su estado actual (lo mantiene un trigger);
   necesario para el REP-02 ("días en estado actual").
9. **`servicio_ruta.cerca_de_orden`**: elemento del itinerario junto al cual está el servicio; permite calcular
   el tiempo de llegada desde el inicio de la ruta (PN-03).
10. **Reportes y consultas como funciones** (`db/05_consultas.sql`): cada REP-01 a REP-08 y cada pregunta de
    negocio PN-01 a PN-13 tiene su función o vista, con los parámetros definidos en la Entrega 1.

## Respuestas de la profesora (30/11/2026)

- Se puede usar **PL/pgSQL** (equivalente de PL/SQL en PostgreSQL).
- **No es obligatorio** entregar el ER modificado; las correcciones se documentan aquí.

## Pendiente (script 02: triggers y funciones)

Reglas "al menos uno" y de flujo que no caben en un constraint simple: RR-01, RR-11, RR-21, RR-25,
RR-36, RR-39, RR-44, E.8, E.10, E.12, E.19, F.1 a F.3, D.5, D.6 y RR-20 (parada no disponible como
transbordo si su vía tiene cierre total).
