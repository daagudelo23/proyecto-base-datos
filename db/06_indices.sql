-- =====================================================================
-- RutasVenezuela - Script 06: indices
-- Requiere 01 a 05. Segun el material de clase (Indices):
--   * Indice PRIMARIO: ya existe en cada clave primaria (B+-tree sobre la PK).
--   * Indice de AGRUPAMIENTO (clustering): CLUSTER sobre un campo no clave; se aplica despues de
--     cargar los datos (db/99_post_carga.sql), porque el orden fisico se fija en ese momento.
--   * Indices SECUNDARIOS: sobre llaves foraneas y columnas de busqueda, filtro y orden.
-- Ademas: indices compuestos, parciales, de expresion, GIN trigram (busqueda avanzada) y BRIN.
-- Autoria: Daniel Agudelo.
-- =====================================================================

-- Busqueda sin distinguir mayusculas ni acentos (pg_trgm + unaccent)
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm  SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS unaccent SCHEMA extensions;

-- unaccent no es IMMUTABLE por defecto; este envoltorio permite usarlo en indices.
CREATE OR REPLACE FUNCTION f_norm(p_texto TEXT) RETURNS TEXT
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT lower(extensions.unaccent('extensions.unaccent'::regdictionary, p_texto)) $$;

REVOKE ALL ON FUNCTION f_norm(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION f_norm(TEXT) TO rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;
GRANT USAGE ON SCHEMA extensions TO rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;

-- ---------------------------------------------------------------------
-- 1. Indices secundarios sobre llaves foraneas (joins y borrados rapidos)
-- ---------------------------------------------------------------------
CREATE INDEX idx_hito_ubicacion        ON hito (id_ubicacion);
CREATE INDEX idx_clasifica_hito_cat    ON clasifica_hito (id_cat);
CREATE INDEX idx_clasifica_ruta_cat    ON clasifica_ruta (id_cat);
CREATE INDEX idx_actividad_hito        ON actividad_cultural (id_hito, fecha_hora_inicio);
CREATE INDEX idx_anclaje_hito          ON pto_anclaje (id_hito);
CREATE INDEX idx_anclaje_recurso       ON pto_anclaje (id_recurso);
CREATE INDEX idx_anclaje_ubicacion     ON pto_anclaje (id_ubicacion);
CREATE INDEX idx_parada_via            ON parada_transporte (id_via);
CREATE INDEX idx_parada_municipio      ON parada_transporte (id_estado, nombre_municipio);
CREATE INDEX idx_parada_cerca_hito     ON parada_cerca_hito (id_hito);
CREATE INDEX idx_ruta_origen           ON ruta (id_estado_origen, nombre_municipio_origen);
CREATE INDEX idx_ruta_destino          ON ruta (id_estado_destino, nombre_municipio_destino);
CREATE INDEX idx_ruta_fija_guia        ON ruta_fija (id_guia);
CREATE INDEX idx_ruta_dinamica_visit   ON ruta_dinamica (id_visitante);
CREATE INDEX idx_item_hito             ON item_itinerario (id_hito) WHERE id_hito IS NOT NULL;
CREATE INDEX idx_item_parada           ON item_itinerario (cod_parada) WHERE cod_parada IS NOT NULL;
CREATE INDEX idx_tramo_via             ON tramo_ruta (id_via);
CREATE INDEX idx_servicio_comercio     ON servicio (id_comercio);
CREATE INDEX idx_servicio_ruta_ruta    ON servicio_ruta (id_ruta);
CREATE INDEX idx_experiencia_ruta      ON experiencia (id_ruta);
CREATE INDEX idx_experiencia_guia      ON experiencia (id_guia);
CREATE INDEX idx_experiencia_comercio  ON experiencia (id_comercio);
CREATE INDEX idx_exp_hito_hito         ON experiencia_hito (id_hito);
CREATE INDEX idx_exp_servicio_serv     ON experiencia_servicio (id_servicio);
CREATE INDEX idx_incidencia_usuario    ON incidencia (id_usuario_genera);
CREATE INDEX idx_incidencia_hito_hito  ON incidencia_hito (id_hito);
CREATE INDEX idx_incidencia_via_via    ON incidencia_via (id_via);
CREATE INDEX idx_visita_visitante      ON visita_hito (id_visitante);
CREATE INDEX idx_visita_hito           ON visita_hito (id_hito, fecha_hora_paso);
CREATE INDEX idx_recorrido_visitante   ON recorrido_realizado (id_visitante);
CREATE INDEX idx_recorrido_ruta        ON recorrido_realizado (id_ruta);
CREATE INDEX idx_evaluacion_visitante  ON evaluacion_exp (id_visitante);
CREATE INDEX idx_evaluacion_visita     ON evaluacion_exp (id_visita)    WHERE id_visita IS NOT NULL;
CREATE INDEX idx_evaluacion_recorrido  ON evaluacion_exp (id_recorrido) WHERE id_recorrido IS NOT NULL;
CREATE INDEX idx_credencial_visitante  ON credencial (id_visitante);
CREATE INDEX idx_credencial_validador  ON credencial (id_validador);
CREATE INDEX idx_credencial_hito       ON credencial (id_hito)     WHERE id_hito IS NOT NULL;
CREATE INDEX idx_credencial_servicio   ON credencial (id_servicio) WHERE id_servicio IS NOT NULL;

-- ---------------------------------------------------------------------
-- 2. Indices compuestos y de filtro/orden frecuente
-- ---------------------------------------------------------------------
-- Consultas de realidad aumentada: caja de coordenadas (hitos_cercanos)
CREATE INDEX idx_ubicacion_coord       ON ubicacion (latitud, longitud);
-- Listados de paradas por modalidad y estado
CREATE INDEX idx_parada_modalidad_est  ON parada_transporte (modalidad, estado_operativo);
-- Incidencias por severidad y estado (REP-03)
CREATE INDEX idx_incidencia_nivel_est  ON incidencia (nivel, estado_reporte);
-- Credenciales por estado y fecha programada (REP-06, vencimientos)
CREATE INDEX idx_credencial_est_fecha  ON credencial (estado_credencial, fecha_hora_programada);
-- Servicios por tipologia (PN-03)
CREATE INDEX idx_servicio_tipologia    ON servicio (lower(tipologia));

-- ---------------------------------------------------------------------
-- 3. Indices parciales (solo las filas que se consultan)
-- ---------------------------------------------------------------------
CREATE INDEX idx_hito_disponible       ON hito (id_estado, nombre) WHERE estado_operativo = 'disponible';
CREATE INDEX idx_incidencia_activas    ON incidencia (fecha_estimada_resolucion) WHERE estado_reporte = 'activo';
CREATE INDEX idx_incidencia_preliminar ON incidencia (fecha_hora_deteccion)      WHERE estado_reporte = 'preliminar';
CREATE INDEX idx_credencial_emitidas   ON credencial (fecha_hora_programada)     WHERE estado_credencial = 'emitido';
CREATE INDEX idx_experiencia_vigencia  ON experiencia (fecha_activacion, fecha_vencimiento);

-- ---------------------------------------------------------------------
-- 4. Busqueda avanzada: GIN trigram sobre texto normalizado (sin acentos ni mayusculas)
--    Uso:  WHERE f_norm(nombre) LIKE '%' || f_norm('panteon') || '%'
-- ---------------------------------------------------------------------
CREATE INDEX idx_hito_nombre_trgm      ON hito      USING gin (f_norm(nombre) extensions.gin_trgm_ops);
CREATE INDEX idx_ruta_nombre_trgm      ON ruta      USING gin (f_norm(nombre_ruta) extensions.gin_trgm_ops);
CREATE INDEX idx_servicio_desc_trgm    ON servicio  USING gin (f_norm(COALESCE(descripcion, '') || ' ' || tipologia) extensions.gin_trgm_ops);
CREATE INDEX idx_parada_nombre_trgm    ON parada_transporte USING gin (f_norm(nombre_descrip) extensions.gin_trgm_ops);
CREATE INDEX idx_experiencia_tit_trgm  ON experiencia USING gin (f_norm(titulo) extensions.gin_trgm_ops);
CREATE INDEX idx_municipio_nombre_trgm ON municipio USING gin (f_norm(nombre_municipio) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------
-- 5. BRIN: columnas de fecha que crecen en orden (tablas de eventos grandes)
-- ---------------------------------------------------------------------
CREATE INDEX idx_visita_paso_brin      ON visita_hito          USING brin (fecha_hora_paso);
CREATE INDEX idx_evaluacion_fecha_brin ON evaluacion_exp       USING brin (fecha_emision);
CREATE INDEX idx_incidencia_det_brin   ON incidencia           USING brin (fecha_hora_deteccion);
