-- =====================================================================
-- RutasVenezuela - Script 05: funciones de consulta (PN), reportes (REP) y valor agregado (VA)
-- Requiere 01 a 04. Las funciones de reporte reciben los parametros del enunciado (Entrega 1, 1.5).
-- Las marcadas SECURITY DEFINER agregan datos de todos los usuarios (la RLS no las limita);
-- el resto corre con los derechos de quien llama.
-- Autoria: ajustar a la realidad del equipo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Distancias (VA-04 radar de realidad aumentada: haversine + diferencia de elevacion)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION distancia_m(lat1 NUMERIC, lon1 NUMERIC, lat2 NUMERIC, lon2 NUMERIC)
RETURNS NUMERIC LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT ROUND((2 * 6371000 * asin(LEAST(1.0::float8, sqrt(
        power(sin(radians(lat2 - lat1) / 2), 2)
      + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2)))))::NUMERIC, 2);
$$;

CREATE OR REPLACE FUNCTION distancia_3d_m(lat1 NUMERIC, lon1 NUMERIC, elev1 NUMERIC,
                                           lat2 NUMERIC, lon2 NUMERIC, elev2 NUMERIC)
RETURNS NUMERIC LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT ROUND(sqrt(power(distancia_m(lat1, lon1, lat2, lon2), 2) + power(elev2 - elev1, 2))::NUMERIC, 2);
$$;

-- PN-05 / VA-04: anclajes de RA cercanos a una posicion (latitud, longitud, elevacion).
-- "activo" indica que el usuario ya esta dentro del radio de activacion del anclaje.
CREATE OR REPLACE FUNCTION hitos_cercanos(p_lat NUMERIC, p_lon NUMERIC, p_elev NUMERIC,
                                          p_radio_m NUMERIC DEFAULT 500)
RETURNS TABLE (id_hito INTEGER, hito VARCHAR, distancia_m NUMERIC, id_anclaje INTEGER, id_recurso INTEGER,
               nombre_arch VARCHAR, tipo_formato VARCHAR, radio_activacion_m NUMERIC, escala NUMERIC,
               azimut NUMERIC, inclinacion NUMERIC, rotacion NUMERIC, activo BOOLEAN)
LANGUAGE sql STABLE AS $$
    SELECT h.id_hito, h.nombre, d.dist, a.id_anclaje, r.id_recurso, r.nombre_arch, r.tipo_formato,
           a.radio_activacion_m, a.escala, a.azimut, a.inclinacion, a.rotacion, d.dist <= a.radio_activacion_m
      FROM pto_anclaje a
      JOIN hito h                    ON h.id_hito = a.id_hito
      JOIN recurso_tridimensional r  ON r.id_recurso = a.id_recurso
      JOIN ubicacion u               ON u.id_ubicacion = a.id_ubicacion
     CROSS JOIN LATERAL (SELECT distancia_3d_m(p_lat, p_lon, p_elev, u.latitud, u.longitud, u.elevacion) AS dist) d
     WHERE u.latitud  BETWEEN p_lat - p_radio_m / 111320.0 AND p_lat + p_radio_m / 111320.0
       AND u.longitud BETWEEN p_lon - p_radio_m / (111320.0 * GREATEST(cos(radians(p_lat)), 0.01))
                          AND p_lon + p_radio_m / (111320.0 * GREATEST(cos(radians(p_lat)), 0.01))
       AND d.dist <= p_radio_m
     ORDER BY d.dist;
$$;

-- ---------------------------------------------------------------------
-- Rutas e itinerarios
-- ---------------------------------------------------------------------

-- Itinerario con distancia y tiempo estimado acumulados desde el inicio (PN-03).
-- Velocidad por defecto: 4.5 km/h (a pie).
CREATE OR REPLACE FUNCTION eta_ruta(p_id_ruta INTEGER, p_velocidad_kmh NUMERIC DEFAULT 4.5)
RETURNS TABLE (nro_orden INTEGER, tipo_item VARCHAR, nombre VARCHAR, latitud NUMERIC, longitud NUMERIC,
               tramo_m NUMERIC, acumulado_m NUMERIC, minutos_acumulados NUMERIC)
LANGUAGE sql STABLE AS $$
    WITH pts AS (
        SELECT i.nro_orden, i.tipo_item, COALESCE(h.nombre, p.nombre_descrip) AS nombre,
               u.latitud, u.longitud, u.elevacion
          FROM item_itinerario i
          LEFT JOIN hito h               ON h.id_hito = i.id_hito
          LEFT JOIN parada_transporte p  ON p.cod_parada = i.cod_parada
          JOIN ubicacion u               ON u.id_ubicacion = COALESCE(h.id_ubicacion, p.id_ubicacion)
         WHERE i.id_ruta = p_id_ruta
    ), seg AS (
        SELECT pts.*,
               COALESCE(distancia_3d_m(lag(pts.latitud) OVER w, lag(pts.longitud) OVER w, lag(pts.elevacion) OVER w,
                                       pts.latitud, pts.longitud, pts.elevacion), 0) AS tramo_m
          FROM pts WINDOW w AS (ORDER BY pts.nro_orden)
    )
    SELECT s.nro_orden, s.tipo_item, s.nombre, s.latitud, s.longitud, s.tramo_m,
           sum(s.tramo_m) OVER (ORDER BY s.nro_orden),
           ROUND(sum(s.tramo_m) OVER (ORDER BY s.nro_orden) / (p_velocidad_kmh * 1000 / 60), 1)
      FROM seg s
     ORDER BY s.nro_orden;
$$;

-- PN-03: servicios de una tipologia a lo largo de una ruta y tiempo de llegada desde el inicio.
CREATE OR REPLACE FUNCTION servicios_en_ruta(p_id_ruta INTEGER, p_tipologia VARCHAR DEFAULT NULL,
                                             p_velocidad_kmh NUMERIC DEFAULT 4.5)
RETURNS TABLE (id_servicio INTEGER, codigo VARCHAR, tipologia VARCHAR, descripcion VARCHAR, precio NUMERIC,
               disponible BOOLEAN, comercio VARCHAR, cerca_de_orden INTEGER, minutos_desde_inicio NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT s.id_servicio, s.codigo, s.tipologia, s.descripcion, s.precio, s.disponible,
           c.razon_social, sr.cerca_de_orden, e.minutos_acumulados
      FROM servicio_ruta sr
      JOIN servicio s   ON s.id_servicio = sr.id_servicio
      JOIN comercio c   ON c.id_usuario = s.id_comercio
      LEFT JOIN eta_ruta(p_id_ruta, p_velocidad_kmh) e ON e.nro_orden = sr.cerca_de_orden
     WHERE sr.id_ruta = p_id_ruta
       AND (p_tipologia IS NULL OR s.tipologia ILIKE p_tipologia)
     ORDER BY e.minutos_acumulados NULLS LAST, s.codigo;
$$;

-- PN-02: rutas de una categoria en un estado o municipio de origen.
CREATE OR REPLACE FUNCTION rutas_por_categoria(p_id_cat INTEGER, p_id_estado INTEGER DEFAULT NULL,
                                               p_municipio VARCHAR DEFAULT NULL)
RETURNS SETOF v_ruta_resumen LANGUAGE sql STABLE AS $$
    SELECT rr.* FROM v_ruta_resumen rr
     WHERE EXISTS (SELECT 1 FROM clasifica_ruta cr WHERE cr.id_ruta = rr.id_ruta AND cr.id_cat = p_id_cat)
       AND (p_id_estado IS NULL OR rr.id_estado_origen = p_id_estado)
       AND (p_municipio IS NULL OR rr.nombre_municipio_origen = p_municipio)
     ORDER BY rr.nombre_ruta;
$$;

-- PN-01: rutas (fijas o dinamicas) en las que esta incluido un hito.
CREATE OR REPLACE FUNCTION hito_rutas(p_id_hito INTEGER)
RETURNS SETOF v_ruta_resumen LANGUAGE sql STABLE AS $$
    SELECT rr.* FROM v_ruta_resumen rr
     WHERE EXISTS (SELECT 1 FROM item_itinerario i WHERE i.id_ruta = rr.id_ruta AND i.id_hito = p_id_hito)
     ORDER BY rr.nombre_ruta;
$$;

-- PN-06: paradas a lo largo de una ruta, con el estado de su via.
CREATE OR REPLACE FUNCTION paradas_en_ruta(p_id_ruta INTEGER)
RETURNS TABLE (nro_orden INTEGER, cod_parada VARCHAR, nombre_descrip VARCHAR, modalidad VARCHAR,
               tarifa NUMERIC, nivel_adecuacion VARCHAR, id_via INTEGER, via_condicion VARCHAR,
               via_estado VARCHAR, incidencias_activas BIGINT, via_operativa BOOLEAN,
               disponible_transbordo BOOLEAN)
LANGUAGE sql STABLE AS $$
    SELECT i.nro_orden, p.cod_parada, p.nombre_descrip, p.modalidad, p.tarifa, p.nivel_adecuacion,
           v.id_via, v.condicion, v.estado_op, n.cnt,
           (v.estado_op = 'habilitada' AND v.condicion <> 'cierre total por mantenimiento' AND n.cnt = 0),
           parada_disponible_transbordo(p.cod_parada)
      FROM item_itinerario i
      JOIN parada_transporte p ON p.cod_parada = i.cod_parada
      JOIN via v               ON v.id_via = p.id_via
     CROSS JOIN LATERAL (SELECT count(*) AS cnt FROM incidencia_via iv
                          WHERE iv.id_via = v.id_via AND incidencia_vigente(iv.num_reporte)) n
     WHERE i.id_ruta = p_id_ruta
     ORDER BY i.nro_orden;
$$;

-- PN-13: rutas que dejan de ser transitables si se cierra una via, y una alternativa
-- (otra ruta entre los mismos municipios, sin esa via y sin semaforo rojo).
CREATE OR REPLACE FUNCTION rutas_afectadas_por_via(p_id_via INTEGER)
RETURNS TABLE (id_ruta INTEGER, nombre_ruta VARCHAR, id_ruta_alternativa INTEGER, ruta_alternativa VARCHAR)
LANGUAGE sql STABLE AS $$
    SELECT r.id_ruta, r.nombre_ruta, alt.id_ruta, alt.nombre_ruta
      FROM ruta r
      LEFT JOIN LATERAL (
            SELECT a.id_ruta, a.nombre_ruta
              FROM ruta a JOIN v_ruta_semaforo s ON s.id_ruta = a.id_ruta
             WHERE a.id_ruta <> r.id_ruta
               AND a.id_estado_origen = r.id_estado_origen AND a.nombre_municipio_origen = r.nombre_municipio_origen
               AND a.id_estado_destino = r.id_estado_destino AND a.nombre_municipio_destino = r.nombre_municipio_destino
               AND NOT EXISTS (SELECT 1 FROM tramo_ruta t2 WHERE t2.id_ruta = a.id_ruta AND t2.id_via = p_id_via)
               AND s.semaforo <> 'rojo'
             ORDER BY a.duracion_min LIMIT 1) alt ON TRUE
     WHERE EXISTS (SELECT 1 FROM tramo_ruta t WHERE t.id_ruta = r.id_ruta AND t.id_via = p_id_via)
     ORDER BY r.nombre_ruta;
$$;

-- VA-01: recomendador de recorridos segun tiempo, movilidad, interes y hora.
CREATE OR REPLACE FUNCTION recomendar_rutas(p_minutos INTEGER, p_movilidad_reducida BOOLEAN DEFAULT FALSE,
                                            p_id_cat INTEGER DEFAULT NULL, p_hora TIME DEFAULT NULL)
RETURNS TABLE (id_ruta INTEGER, nombre_ruta VARCHAR, duracion_min INTEGER, nivel_dificultad VARCHAR,
               horario_inicio TIME, semaforo TEXT, calificacion_promedio NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT rr.id_ruta, rr.nombre_ruta, rr.duracion_min, rr.nivel_dificultad, rr.horario_inicio,
           s.semaforo, rr.calificacion_promedio
      FROM v_ruta_resumen rr
      JOIN v_ruta_semaforo s  ON s.id_ruta = rr.id_ruta
      JOIN v_ruta_accesible a ON a.id_ruta = rr.id_ruta
     WHERE rr.duracion_min <= p_minutos
       AND s.semaforo <> 'rojo'
       AND (NOT p_movilidad_reducida OR a.apta_movilidad_reducida)
       AND (p_id_cat IS NULL OR EXISTS (SELECT 1 FROM clasifica_ruta cr WHERE cr.id_ruta = rr.id_ruta AND cr.id_cat = p_id_cat))
       AND (p_hora IS NULL OR rr.horario_inicio >= p_hora)
     ORDER BY (s.semaforo = 'verde') DESC, rr.calificacion_promedio DESC NULLS LAST, rr.duracion_min DESC;
$$;

-- ---------------------------------------------------------------------
-- Credenciales y experiencias (PN-07, VA-05)
-- ---------------------------------------------------------------------

-- PN-07: autenticidad y vigencia de una credencial (para comercio y guia).
CREATE OR REPLACE FUNCTION verificar_credencial(p_codigo VARCHAR)
RETURNS TABLE (autentica BOOLEAN, vigente BOOLEAN, estado VARCHAR, motivo TEXT,
               fecha_hora_programada TIMESTAMP, tipo_objeto VARCHAR, objeto TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    RETURN QUERY
    SELECT TRUE,
           (c.estado_credencial = 'emitido' AND c.fecha_hora_programada::DATE >= CURRENT_DATE),
           c.estado_credencial,
           CASE WHEN c.estado_credencial = 'canjeado'  THEN 'Ya fue canjeada'
                WHEN c.estado_credencial = 'cancelado' THEN 'Fue cancelada'
                WHEN c.estado_credencial = 'vencido'   THEN 'Esta vencida'
                WHEN c.fecha_hora_programada::DATE < CURRENT_DATE THEN 'Su fecha programada ya pasó'
                ELSE 'Válida' END,
           c.fecha_hora_programada, c.tipo_objeto,
           COALESCE(h.nombre, s.tipologia || ' ' || s.codigo)::TEXT
      FROM credencial c
      LEFT JOIN hito h     ON h.id_hito = c.id_hito
      LEFT JOIN servicio s ON s.id_servicio = c.id_servicio
     WHERE c.codigo_verificacion = p_codigo;
    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, FALSE, NULL::VARCHAR, 'No existe una credencial con ese código'::TEXT,
                            NULL::TIMESTAMP, NULL::VARCHAR, NULL::TEXT;
    END IF;
END $$;

-- PN-07: experiencias promocionales vigentes (opcionalmente de una ruta).
CREATE OR REPLACE FUNCTION experiencias_vigentes(p_id_ruta INTEGER DEFAULT NULL)
RETURNS TABLE (id_experiencia INTEGER, titulo VARCHAR, descripcion TEXT, precio_total NUMERIC,
               descuento NUMERIC, cupo_maximo INTEGER, cod_promocional VARCHAR, ruta VARCHAR,
               comercio VARCHAR, fecha_vencimiento DATE)
LANGUAGE sql STABLE AS $$
    SELECT e.id_experiencia, e.titulo, e.descripcion, e.precio_total, e.descuento, e.cupo_maximo,
           e.cod_promocional, r.nombre_ruta, c.razon_social, e.fecha_vencimiento
      FROM experiencia e
      JOIN ruta r     ON r.id_ruta = e.id_ruta
      JOIN comercio c ON c.id_usuario = e.id_comercio
     WHERE CURRENT_DATE BETWEEN e.fecha_activacion AND e.fecha_vencimiento
       AND (p_id_ruta IS NULL OR e.id_ruta = p_id_ruta)
     ORDER BY e.fecha_vencimiento;
$$;

-- ---------------------------------------------------------------------
-- REPORTES (REP-01 a REP-08)
-- ---------------------------------------------------------------------

-- REP-01: afluencia y demanda por hito. Parametros: rango de fechas, estado, categoria.
CREATE OR REPLACE FUNCTION rep_afluencia_hito(p_desde DATE DEFAULT NULL, p_hasta DATE DEFAULT NULL,
                                              p_id_estado INTEGER DEFAULT NULL, p_id_cat INTEGER DEFAULT NULL)
RETURNS TABLE (ranking BIGINT, id_hito INTEGER, hito VARCHAR, estado VARCHAR, municipio VARCHAR,
               n_evaluaciones BIGINT, n_canjes BIGINT, calificacion_promedio NUMERIC)
LANGUAGE sql STABLE AS $$
    WITH ev AS (
        SELECT v.id_hito, count(*) AS n, round(avg(e.calificacion), 2) AS prom
          FROM evaluacion_exp e JOIN visita_hito v ON v.id_visita = e.id_visita
         WHERE e.tipo_evaluacion = 'hito' AND v.verificada
           AND (p_desde IS NULL OR e.fecha_emision::DATE >= p_desde)
           AND (p_hasta IS NULL OR e.fecha_emision::DATE <= p_hasta)
         GROUP BY v.id_hito
    ), cj AS (
        SELECT c.id_hito, count(*) AS n FROM credencial c
         WHERE c.tipo_objeto = 'hito' AND c.estado_credencial = 'canjeado'
           AND (p_desde IS NULL OR c.fecha_hora_canje::DATE >= p_desde)
           AND (p_hasta IS NULL OR c.fecha_hora_canje::DATE <= p_hasta)
         GROUP BY c.id_hito
    )
    SELECT rank() OVER (ORDER BY COALESCE(ev.n, 0) + COALESCE(cj.n, 0) DESC, ev.prom DESC NULLS LAST),
           h.id_hito, h.nombre, es.nombre_estado, h.nombre_municipio,
           COALESCE(ev.n, 0), COALESCE(cj.n, 0), ev.prom
      FROM hito h
      JOIN estado es ON es.id_estado = h.id_estado
      LEFT JOIN ev ON ev.id_hito = h.id_hito
      LEFT JOIN cj ON cj.id_hito = h.id_hito
     WHERE (p_id_estado IS NULL OR h.id_estado = p_id_estado)
       AND (p_id_cat IS NULL OR EXISTS (SELECT 1 FROM clasifica_hito ch WHERE ch.id_hito = h.id_hito AND ch.id_cat = p_id_cat))
     ORDER BY 1, 3;
$$;

-- REP-02: estado de conservacion de hitos. Parametros: estado operativo, estado federal, categoria.
-- Agrega el municipio y el nivel de conservacion (columna derivada):
--   Critico = cerrado permanentemente; Deficiente = clausurado temporalmente;
--   Regular = en restauracion, o disponible con al menos una incidencia activa; Excelente = disponible sin incidencias.
-- (Autor: Salome Alburjas)
DROP FUNCTION IF EXISTS rep_conservacion_hitos(VARCHAR, INTEGER);
CREATE OR REPLACE FUNCTION rep_conservacion_hitos(p_estado_operativo VARCHAR DEFAULT NULL,
                                                  p_id_estado INTEGER DEFAULT NULL,
                                                  p_id_cat INTEGER DEFAULT NULL)
RETURNS TABLE (id_hito INTEGER, hito VARCHAR, estado VARCHAR, municipio VARCHAR, categorias TEXT,
               estado_operativo VARCHAR, incidencias_activas BIGINT, dias_en_estado INTEGER,
               nivel_conservacion TEXT)
LANGUAGE sql STABLE AS $$
    SELECT f.id_hito, f.nombre, f.nombre_estado, f.nombre_municipio, f.categorias, f.estado_operativo,
           f.incidencias_activas, (CURRENT_DATE - f.fecha_estado_operativo),
           CASE WHEN f.estado_operativo = 'cerrado permanentemente' THEN 'Crítico'
                WHEN f.estado_operativo = 'clausurado temporalmente' THEN 'Deficiente'
                WHEN f.estado_operativo = 'en restauración' OR f.incidencias_activas > 0 THEN 'Regular'
                ELSE 'Excelente' END
      FROM v_hito_ficha f
     WHERE (p_estado_operativo IS NULL OR f.estado_operativo = p_estado_operativo)
       AND (p_id_estado IS NULL OR f.id_estado = p_id_estado)
       AND (p_id_cat IS NULL OR EXISTS (SELECT 1 FROM clasifica_hito ch
                                         WHERE ch.id_hito = f.id_hito AND ch.id_cat = p_id_cat))
     ORDER BY (f.estado_operativo = 'disponible'), (CURRENT_DATE - f.fecha_estado_operativo) DESC, f.nombre;
$$;

-- REP-03: incidencias por severidad, estado y fechas. (Muestra el identificador de quien reporta.)
CREATE OR REPLACE FUNCTION rep_incidencias(p_nivel VARCHAR DEFAULT NULL, p_estado_reporte VARCHAR DEFAULT NULL,
                                           p_desde DATE DEFAULT NULL, p_hasta DATE DEFAULT NULL)
RETURNS TABLE (num_reporte INTEGER, tipo_objeto TEXT, objeto TEXT, nivel VARCHAR, estado_reporte VARCHAR,
               reportado_por VARCHAR, fecha_deteccion TIMESTAMP, resolucion_estimada TIMESTAMP, dias_atraso INTEGER)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT i.num_reporte,
           CASE WHEN ih.num_reporte IS NOT NULL THEN 'hito' ELSE 'via' END,
           COALESCE(h.nombre, 'Vía ' || v.id_via || ' (' || v.tipo_via || ')'),
           i.nivel, i.estado_reporte, u.identificador_acceso, i.fecha_hora_deteccion,
           COALESCE(i.fecha_prorroga, i.fecha_estimada_resolucion),
           CASE WHEN i.estado_reporte <> 'resuelto'
                THEN GREATEST(0, CURRENT_DATE - COALESCE(i.fecha_prorroga, i.fecha_estimada_resolucion)::DATE)
                ELSE 0 END
      FROM incidencia i
      JOIN usuario u               ON u.id_usuario = i.id_usuario_genera
      LEFT JOIN incidencia_hito ih ON ih.num_reporte = i.num_reporte
      LEFT JOIN hito h             ON h.id_hito = ih.id_hito
      LEFT JOIN incidencia_via iv  ON iv.num_reporte = i.num_reporte
      LEFT JOIN via v              ON v.id_via = iv.id_via
     WHERE (p_nivel IS NULL OR i.nivel = p_nivel)
       AND (p_estado_reporte IS NULL OR i.estado_reporte = p_estado_reporte)
       AND (p_desde IS NULL OR i.fecha_hora_deteccion::DATE >= p_desde)
       AND (p_hasta IS NULL OR i.fecha_hora_deteccion::DATE <= p_hasta)
     ORDER BY (i.nivel = 'crítico') DESC, i.fecha_hora_deteccion DESC;
$$;

-- REP-04: ranking de rutas por calidad y seguridad. Parametros: categoria, estado, minimo de evaluaciones,
-- municipio de origen (texto, sin acentos ni mayusculas). "origen" = 'Estado (Municipio)'.
-- (Autor: Salome Alburjas)
DROP FUNCTION IF EXISTS rep_ranking_rutas(INTEGER, INTEGER, INTEGER);
CREATE OR REPLACE FUNCTION rep_ranking_rutas(p_id_cat INTEGER DEFAULT NULL, p_id_estado INTEGER DEFAULT NULL,
                                             p_min_evaluaciones INTEGER DEFAULT 1,
                                             p_municipio VARCHAR DEFAULT NULL)
RETURNS TABLE (ranking BIGINT, id_ruta INTEGER, ruta VARCHAR, estado_origen VARCHAR, municipio_origen VARCHAR,
               origen TEXT, calificacion_promedio NUMERIC, seguridad_promedio NUMERIC, n_evaluaciones BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    WITH ev AS (
        SELECT rr.id_ruta, count(*) AS n, round(avg(e.calificacion), 2) AS cal, round(avg(e.indice_seguridad), 2) AS seg
          FROM evaluacion_exp e JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
         WHERE e.tipo_evaluacion = 'ruta'
         GROUP BY rr.id_ruta
    )
    SELECT rank() OVER (ORDER BY ev.cal DESC, ev.seg DESC), r.id_ruta, r.nombre_ruta, es.nombre_estado,
           r.nombre_municipio_origen, es.nombre_estado || ' (' || r.nombre_municipio_origen || ')',
           ev.cal, ev.seg, ev.n
      FROM ruta r
      JOIN ev ON ev.id_ruta = r.id_ruta
      JOIN estado es ON es.id_estado = r.id_estado_origen
     WHERE ev.n >= p_min_evaluaciones
       AND (p_id_estado IS NULL OR r.id_estado_origen = p_id_estado)
       AND (p_municipio IS NULL OR f_norm(r.nombre_municipio_origen) LIKE '%' || f_norm(p_municipio) || '%')
       AND (p_id_cat IS NULL OR EXISTS (SELECT 1 FROM clasifica_ruta cr WHERE cr.id_ruta = r.id_ruta AND cr.id_cat = p_id_cat))
     ORDER BY 1, 3;
$$;

-- REP-05 / VA-06: desempeno y reputacion de guias. Parametros: zona, idioma, especialidad.
-- puntaje = 60 % calificacion + 20 % trayectoria (tope 20 anios) + 20 % rutas dirigidas (tope 10), sobre 5.
-- Agrega la posicion (ranking por puntaje) y "guia" (RTN y licencia: la base no guarda el nombre del guia).
-- (Autor: Salome Alburjas)
DROP FUNCTION IF EXISTS rep_desempeno_guias(VARCHAR, VARCHAR, VARCHAR);
CREATE OR REPLACE FUNCTION rep_desempeno_guias(p_zona VARCHAR DEFAULT NULL, p_idioma VARCHAR DEFAULT NULL,
                                               p_especialidad VARCHAR DEFAULT NULL)
RETURNS TABLE (ranking BIGINT, id_usuario INTEGER, guia TEXT, nrtn VARCHAR, licencia VARCHAR, zona VARCHAR,
               acreditacion VARCHAR, anios_trayectoria SMALLINT, tarifa_hora NUMERIC, idiomas TEXT,
               especialidades TEXT, rutas_dirigidas BIGINT, experiencias BIGINT, calificacion_promedio NUMERIC,
               puntaje_reputacion NUMERIC)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    WITH base AS (
        SELECT g.id_usuario, g.nrtn, g.licencia, g.zona, g.acreditacion, g.anios_trayectoria, g.tarifa_hora,
               COALESCE((SELECT string_agg(gi.idioma, ', ' ORDER BY gi.idioma) FROM guia_idioma gi WHERE gi.id_usuario = g.id_usuario), '') AS idiomas,
               COALESCE((SELECT string_agg(ge.especialidad, ', ' ORDER BY ge.especialidad) FROM guia_especialidad ge WHERE ge.id_usuario = g.id_usuario), '') AS especialidades,
               s.rutas, (SELECT count(*) FROM experiencia x WHERE x.id_guia = g.id_usuario) AS exps, s.cal,
               ROUND(0.6 * COALESCE(s.cal, 0)
                   + 0.2 * LEAST(COALESCE(g.anios_trayectoria, 0), 20) / 20.0 * 5
                   + 0.2 * LEAST(s.rutas, 10) / 10.0 * 5, 2) AS puntaje
          FROM guia g
         CROSS JOIN LATERAL (
                SELECT (SELECT count(*) FROM ruta_fija rf WHERE rf.id_guia = g.id_usuario) AS rutas,
                       (SELECT round(avg(e.calificacion), 2)
                          FROM evaluacion_exp e
                          JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
                          JOIN ruta_fija rf ON rf.id_ruta = rr.id_ruta
                         WHERE rf.id_guia = g.id_usuario) AS cal) s
         WHERE (p_zona IS NULL OR g.zona ILIKE '%' || p_zona || '%')
           AND (p_idioma IS NULL OR EXISTS (SELECT 1 FROM guia_idioma gi WHERE gi.id_usuario = g.id_usuario AND gi.idioma ILIKE p_idioma))
           AND (p_especialidad IS NULL OR EXISTS (SELECT 1 FROM guia_especialidad ge WHERE ge.id_usuario = g.id_usuario AND ge.especialidad ILIKE '%' || p_especialidad || '%'))
    )
    SELECT rank() OVER (ORDER BY b.puntaje DESC), b.id_usuario, b.nrtn || ' / ' || b.licencia, b.nrtn, b.licencia,
           b.zona, b.acreditacion, b.anios_trayectoria, b.tarifa_hora, b.idiomas, b.especialidades,
           b.rutas, b.exps, b.cal, b.puntaje
      FROM base b
     ORDER BY b.puntaje DESC, b.nrtn;
$$;

-- REP-06: ventas de credenciales e ingresos. Parametros: fechas, comercio validador, hito/servicio.
-- (Con los derechos de quien llama: la RLS hace que un comercio solo vea sus propias credenciales.)
CREATE OR REPLACE FUNCTION rep_ventas_credenciales(p_desde DATE DEFAULT NULL, p_hasta DATE DEFAULT NULL,
                                                   p_id_comercio INTEGER DEFAULT NULL, p_tipo VARCHAR DEFAULT NULL)
RETURNS TABLE (tipo_objeto VARCHAR, objeto TEXT, emitidas BIGINT, canjeadas BIGINT, canceladas BIGINT,
               vencidas BIGINT, ingreso_total NUMERIC, tasa_canje NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT x.tipo_objeto, x.objeto,
           count(*) FILTER (WHERE x.estado_credencial = 'emitido'),
           count(*) FILTER (WHERE x.estado_credencial = 'canjeado'),
           count(*) FILTER (WHERE x.estado_credencial = 'cancelado'),
           count(*) FILTER (WHERE x.estado_credencial = 'vencido'),
           COALESCE(sum(x.monto_abonado) FILTER (WHERE x.estado_credencial <> 'cancelado'), 0),
           round(100.0 * count(*) FILTER (WHERE x.estado_credencial = 'canjeado') / count(*), 1)
      FROM (
        SELECT c.tipo_objeto, COALESCE(h.nombre, s.tipologia || ' ' || s.codigo) AS objeto,
               c.estado_credencial, c.monto_abonado
          FROM credencial c
          LEFT JOIN hito h     ON h.id_hito = c.id_hito
          LEFT JOIN servicio s ON s.id_servicio = c.id_servicio
         WHERE (p_desde IS NULL OR c.fecha_hora_programada::DATE >= p_desde)
           AND (p_hasta IS NULL OR c.fecha_hora_programada::DATE <= p_hasta)
           AND (p_id_comercio IS NULL OR c.id_validador = p_id_comercio)
           AND (p_tipo IS NULL OR c.tipo_objeto = p_tipo)
      ) x
     GROUP BY x.tipo_objeto, x.objeto
     ORDER BY 7 DESC, x.objeto;
$$;

-- REP-07: accesibilidad y estado del transporte. Parametros: modalidad, estado, adecuacion.
CREATE OR REPLACE FUNCTION rep_accesibilidad_transporte(p_modalidad VARCHAR DEFAULT NULL,
                                                        p_estado VARCHAR DEFAULT NULL,
                                                        p_adecuacion VARCHAR DEFAULT NULL)
RETURNS TABLE (cod_parada VARCHAR, nombre_descrip VARCHAR, modalidad VARCHAR, tarifa NUMERIC,
               nivel_adecuacion VARCHAR, estado_operativo VARCHAR, id_via INTEGER, tipo_via VARCHAR,
               condicion_via VARCHAR, estado_via VARCHAR, alerta TEXT)
LANGUAGE sql STABLE AS $$
    SELECT p.cod_parada, p.nombre_descrip, p.modalidad, p.tarifa, p.nivel_adecuacion, p.estado_operativo,
           v.id_via, v.tipo_via, v.condicion, v.estado_op,
           CASE WHEN p.nivel_adecuacion = 'ninguna' AND (v.estado_op = 'cerrada' OR v.condicion = 'cierre total por mantenimiento')
                     THEN 'Sin adecuación y vía cerrada'
                WHEN p.nivel_adecuacion = 'ninguna' THEN 'Sin adecuación para discapacidad'
                WHEN v.estado_op = 'cerrada' OR v.condicion = 'cierre total por mantenimiento' THEN 'Vía cerrada'
                ELSE 'Sin alertas' END
      FROM parada_transporte p JOIN via v ON v.id_via = p.id_via
     WHERE (p_modalidad IS NULL OR p.modalidad = p_modalidad)
       AND (p_estado IS NULL OR p.estado_operativo = p_estado)
       AND (p_adecuacion IS NULL OR p.nivel_adecuacion = p_adecuacion)
     ORDER BY (CASE WHEN p.nivel_adecuacion = 'ninguna' OR v.estado_op = 'cerrada'
                      OR v.condicion = 'cierre total por mantenimiento' THEN 0 ELSE 1 END), p.cod_parada;
$$;

-- REP-08: cobertura de realidad aumentada. Parametros: estado, categoria.
CREATE OR REPLACE FUNCTION rep_cobertura_ra(p_id_estado INTEGER DEFAULT NULL, p_id_cat INTEGER DEFAULT NULL)
RETURNS TABLE (id_hito INTEGER, hito VARCHAR, estado VARCHAR, n_anclajes BIGINT, n_recursos BIGINT,
               formatos TEXT, bytes_total BIGINT)
LANGUAGE sql STABLE AS $$
    SELECT h.id_hito, h.nombre, es.nombre_estado,
           (SELECT count(*) FROM pto_anclaje a WHERE a.id_hito = h.id_hito),
           (SELECT count(DISTINCT a.id_recurso) FROM pto_anclaje a WHERE a.id_hito = h.id_hito),
           COALESCE((SELECT string_agg(DISTINCT r.tipo_formato, ', ')
                       FROM pto_anclaje a JOIN recurso_tridimensional r ON r.id_recurso = a.id_recurso
                      WHERE a.id_hito = h.id_hito), ''),
           (SELECT COALESCE(sum(r.tamano_bytes), 0)::BIGINT FROM recurso_tridimensional r
             WHERE r.id_recurso IN (SELECT a.id_recurso FROM pto_anclaje a WHERE a.id_hito = h.id_hito))
      FROM hito h JOIN estado es ON es.id_estado = h.id_estado
     WHERE (p_id_estado IS NULL OR h.id_estado = p_id_estado)
       AND (p_id_cat IS NULL OR EXISTS (SELECT 1 FROM clasifica_hito ch WHERE ch.id_hito = h.id_hito AND ch.id_cat = p_id_cat))
     ORDER BY 4 DESC, h.nombre;
$$;

-- ---------------------------------------------------------------------
-- Privilegios de ejecucion (por defecto PostgreSQL concede EXECUTE a PUBLIC: se revoca)
-- ---------------------------------------------------------------------
REVOKE ALL ON FUNCTION distancia_m(NUMERIC, NUMERIC, NUMERIC, NUMERIC),
    distancia_3d_m(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC),
    hitos_cercanos(NUMERIC, NUMERIC, NUMERIC, NUMERIC), eta_ruta(INTEGER, NUMERIC),
    servicios_en_ruta(INTEGER, VARCHAR, NUMERIC), rutas_por_categoria(INTEGER, INTEGER, VARCHAR),
    hito_rutas(INTEGER), paradas_en_ruta(INTEGER), rutas_afectadas_por_via(INTEGER),
    recomendar_rutas(INTEGER, BOOLEAN, INTEGER, TIME), verificar_credencial(VARCHAR),
    experiencias_vigentes(INTEGER), rep_afluencia_hito(DATE, DATE, INTEGER, INTEGER),
    rep_conservacion_hitos(VARCHAR, INTEGER, INTEGER), rep_incidencias(VARCHAR, VARCHAR, DATE, DATE),
    rep_ranking_rutas(INTEGER, INTEGER, INTEGER, VARCHAR), rep_desempeno_guias(VARCHAR, VARCHAR, VARCHAR),
    rep_ventas_credenciales(DATE, DATE, INTEGER, VARCHAR),
    rep_accesibilidad_transporte(VARCHAR, VARCHAR, VARCHAR), rep_cobertura_ra(INTEGER, INTEGER)
    FROM PUBLIC;

-- Consultas abiertas a todos los roles de negocio
GRANT EXECUTE ON FUNCTION distancia_m(NUMERIC, NUMERIC, NUMERIC, NUMERIC),
    distancia_3d_m(NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC, NUMERIC),
    hitos_cercanos(NUMERIC, NUMERIC, NUMERIC, NUMERIC), eta_ruta(INTEGER, NUMERIC),
    servicios_en_ruta(INTEGER, VARCHAR, NUMERIC), rutas_por_categoria(INTEGER, INTEGER, VARCHAR),
    hito_rutas(INTEGER), paradas_en_ruta(INTEGER), recomendar_rutas(INTEGER, BOOLEAN, INTEGER, TIME),
    experiencias_vigentes(INTEGER)
    TO rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;
GRANT EXECUTE ON FUNCTION rutas_afectadas_por_via(INTEGER) TO rol_admin, rol_funcionario, rol_visitante;
GRANT EXECUTE ON FUNCTION verificar_credencial(VARCHAR) TO rol_admin, rol_funcionario, rol_comercio, rol_guia;

-- Reportes segun el rol interesado (Entrega 1, 1.5)
GRANT EXECUTE ON FUNCTION rep_afluencia_hito(DATE, DATE, INTEGER, INTEGER),
    rep_conservacion_hitos(VARCHAR, INTEGER, INTEGER), rep_incidencias(VARCHAR, VARCHAR, DATE, DATE),
    rep_accesibilidad_transporte(VARCHAR, VARCHAR, VARCHAR) TO rol_admin, rol_funcionario;
GRANT EXECUTE ON FUNCTION rep_ranking_rutas(INTEGER, INTEGER, INTEGER, VARCHAR)
    TO rol_admin, rol_funcionario, rol_visitante;
GRANT EXECUTE ON FUNCTION rep_desempeno_guias(VARCHAR, VARCHAR, VARCHAR)
    TO rol_admin, rol_funcionario, rol_comercio;
GRANT EXECUTE ON FUNCTION rep_ventas_credenciales(DATE, DATE, INTEGER, VARCHAR)
    TO rol_admin, rol_funcionario, rol_comercio;
GRANT EXECUTE ON FUNCTION rep_cobertura_ra(INTEGER, INTEGER) TO rol_admin;
