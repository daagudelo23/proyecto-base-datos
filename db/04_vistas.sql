-- =====================================================================
-- RutasVenezuela - Script 04: vistas
-- Requiere 01, 02 y 03. Soportan las preguntas de negocio (PN), los valores agregados (VA)
-- y las pantallas de la aplicacion. Las vistas corren con los derechos del propietario y solo
-- exponen columnas no sensibles; el acceso se concede por rol al final del script.
-- Autoria: ajustar a la realidad del equipo.
-- =====================================================================

-- PN-01: ficha integral de un hito.   (Autor: Daniel Agudelo)
CREATE OR REPLACE VIEW v_hito_ficha AS
SELECT h.id_hito, h.nombre, h.id_estado, es.nombre_estado, h.nombre_municipio, h.nombre_parroquia,
       u.latitud, u.longitud, u.elevacion,
       h.estado_operativo, h.fecha_estado_operativo, h.libre_acceso, h.hora_apertura, h.hora_cierre,
       COALESCE((SELECT string_agg(c.nombre, ', ' ORDER BY c.nombre)
                   FROM clasifica_hito ch JOIN categoria c ON c.id_cat = ch.id_cat
                  WHERE ch.id_hito = h.id_hito), '') AS categorias,
       (SELECT count(DISTINCT i.id_ruta) FROM item_itinerario i WHERE i.id_hito = h.id_hito) AS n_rutas,
       (SELECT count(*) FROM incidencia_hito ih
         WHERE ih.id_hito = h.id_hito AND incidencia_vigente(ih.num_reporte)) AS incidencias_activas,
       (SELECT round(avg(ev.calificacion), 2)
          FROM evaluacion_exp ev JOIN visita_hito v ON v.id_visita = ev.id_visita
         WHERE v.id_hito = h.id_hito) AS calificacion_promedio,
       (SELECT count(*) FROM evaluacion_exp ev JOIN visita_hito v ON v.id_visita = ev.id_visita
         WHERE v.id_hito = h.id_hito) AS n_evaluaciones
  FROM hito h
  JOIN estado es    ON es.id_estado = h.id_estado
  JOIN ubicacion u  ON u.id_ubicacion = h.id_ubicacion;

-- Resumen de rutas (PN-02, PN-04, REP-04, recomendador).   (Autor: Daniel Agudelo)
CREATE OR REPLACE VIEW v_ruta_resumen AS
SELECT r.id_ruta, r.nombre_ruta,
       r.id_estado_origen, eo.nombre_estado AS estado_origen, r.nombre_municipio_origen,
       r.id_estado_destino, ed.nombre_estado AS estado_destino, r.nombre_municipio_destino,
       r.duracion_min, r.nivel_dificultad, r.horario_inicio,
       CASE WHEN rf.id_ruta IS NOT NULL THEN 'fija' ELSE 'dinamica' END AS tipo_ruta,
       rf.id_guia, rd.id_visitante AS id_creador,
       COALESCE((SELECT string_agg(c.nombre, ', ' ORDER BY c.nombre)
                   FROM clasifica_ruta cr JOIN categoria c ON c.id_cat = cr.id_cat
                  WHERE cr.id_ruta = r.id_ruta), '') AS categorias,
       (SELECT count(*) FROM item_itinerario i WHERE i.id_ruta = r.id_ruta) AS n_elementos,
       (SELECT COALESCE(sum(v.longitud_mts), 0) FROM tramo_ruta t JOIN via v ON v.id_via = t.id_via
         WHERE t.id_ruta = r.id_ruta) AS longitud_total_m,
       (SELECT round(avg(e.calificacion), 2) FROM evaluacion_exp e
          JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
         WHERE rr.id_ruta = r.id_ruta) AS calificacion_promedio,
       (SELECT round(avg(e.indice_seguridad), 2) FROM evaluacion_exp e
          JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
         WHERE rr.id_ruta = r.id_ruta) AS seguridad_promedio,
       (SELECT count(*) FROM evaluacion_exp e
          JOIN recorrido_realizado rr ON rr.id_recorrido = e.id_recorrido
         WHERE rr.id_ruta = r.id_ruta) AS n_evaluaciones
  FROM ruta r
  JOIN estado eo ON eo.id_estado = r.id_estado_origen
  JOIN estado ed ON ed.id_estado = r.id_estado_destino
  LEFT JOIN ruta_fija rf      ON rf.id_ruta = r.id_ruta
  LEFT JOIN ruta_dinamica rd  ON rd.id_ruta = r.id_ruta;

-- PN-04: calificaciones, seguridad y comentarios de una ruta.   (Autor: Salome Alburjas)
-- Solo se muestra el nombre de pila del autor.
CREATE OR REPLACE VIEW v_evaluaciones_ruta AS
SELECT rr.id_ruta, ev.id_evaluacion, ev.codigo_resena, ev.calificacion, ev.indice_seguridad,
       ev.opinion, ev.fecha_emision, vi.nombres AS autor
  FROM evaluacion_exp ev
  JOIN recorrido_realizado rr ON rr.id_recorrido = ev.id_recorrido
  JOIN visitante vi           ON vi.id_usuario = ev.id_visitante
 WHERE ev.tipo_evaluacion = 'ruta';

-- VA-02: semaforo de ruta (verde / amarillo / rojo).   (Autor: Daniel Agudelo)
--   rojo     = via cerrada, hito cerrado permanentemente o incidencia critica vigente
--   amarillo = via en mantenimiento, hito en restauracion/clausurado o incidencia media vigente
CREATE OR REPLACE VIEW v_ruta_semaforo AS
WITH base AS (
    SELECT r.id_ruta,
        EXISTS (SELECT 1 FROM tramo_ruta t JOIN via v ON v.id_via = t.id_via
                 WHERE t.id_ruta = r.id_ruta
                   AND (v.estado_op = 'cerrada' OR v.condicion = 'cierre total por mantenimiento')) AS via_cerrada,
        EXISTS (SELECT 1 FROM tramo_ruta t JOIN via v ON v.id_via = t.id_via
                 WHERE t.id_ruta = r.id_ruta AND v.estado_op = 'en mantenimiento') AS via_mantenimiento,
        EXISTS (SELECT 1 FROM item_itinerario i JOIN hito h ON h.id_hito = i.id_hito
                 WHERE i.id_ruta = r.id_ruta AND h.estado_operativo = 'cerrado permanentemente') AS hito_cerrado,
        EXISTS (SELECT 1 FROM item_itinerario i JOIN hito h ON h.id_hito = i.id_hito
                 WHERE i.id_ruta = r.id_ruta
                   AND h.estado_operativo IN ('clausurado temporalmente', 'en restauración')) AS hito_restringido,
        EXISTS (SELECT 1 FROM incidencia n
                 WHERE incidencia_vigente(n.num_reporte) AND n.nivel = 'crítico'
                   AND (EXISTS (SELECT 1 FROM incidencia_hito ih JOIN item_itinerario i ON i.id_hito = ih.id_hito
                                 WHERE ih.num_reporte = n.num_reporte AND i.id_ruta = r.id_ruta)
                     OR EXISTS (SELECT 1 FROM incidencia_via iv JOIN tramo_ruta t ON t.id_via = iv.id_via
                                 WHERE iv.num_reporte = n.num_reporte AND t.id_ruta = r.id_ruta))) AS incidencia_critica,
        EXISTS (SELECT 1 FROM incidencia n
                 WHERE incidencia_vigente(n.num_reporte) AND n.nivel = 'medio'
                   AND (EXISTS (SELECT 1 FROM incidencia_hito ih JOIN item_itinerario i ON i.id_hito = ih.id_hito
                                 WHERE ih.num_reporte = n.num_reporte AND i.id_ruta = r.id_ruta)
                     OR EXISTS (SELECT 1 FROM incidencia_via iv JOIN tramo_ruta t ON t.id_via = iv.id_via
                                 WHERE iv.num_reporte = n.num_reporte AND t.id_ruta = r.id_ruta))) AS incidencia_media
      FROM ruta r
)
SELECT b.*,
       CASE WHEN b.via_cerrada OR b.hito_cerrado OR b.incidencia_critica THEN 'rojo'
            WHEN b.via_mantenimiento OR b.hito_restringido OR b.incidencia_media THEN 'amarillo'
            ELSE 'verde' END AS semaforo
  FROM base b;

-- PN-08: rutas aptas para movilidad reducida.   (Autor: Daniel Agudelo)
CREATE OR REPLACE VIEW v_ruta_accesible AS
SELECT r.id_ruta, r.nombre_ruta,
       NOT EXISTS (SELECT 1 FROM tramo_ruta t JOIN via v ON v.id_via = t.id_via
                    WHERE t.id_ruta = r.id_ruta
                      AND v.condicion IN ('con escalinatas', 'con desnivel', 'cierre total por mantenimiento')) AS vias_sin_barreras,
       NOT EXISTS (SELECT 1 FROM item_itinerario i JOIN parada_transporte p ON p.cod_parada = i.cod_parada
                    WHERE i.id_ruta = r.id_ruta AND p.nivel_adecuacion = 'ninguna') AS paradas_adecuadas,
       (NOT EXISTS (SELECT 1 FROM tramo_ruta t JOIN via v ON v.id_via = t.id_via
                     WHERE t.id_ruta = r.id_ruta
                       AND v.condicion IN ('con escalinatas', 'con desnivel', 'cierre total por mantenimiento'))
        AND NOT EXISTS (SELECT 1 FROM item_itinerario i JOIN parada_transporte p ON p.cod_parada = i.cod_parada
                         WHERE i.id_ruta = r.id_ruta AND p.nivel_adecuacion = 'ninguna')) AS apta_movilidad_reducida
  FROM ruta r;

-- PN-09: incidencias pendientes de verificacion o vencidas sin prorroga.   (Autor: Salome Alburjas)
CREATE OR REPLACE VIEW v_incidencias_pendientes AS
SELECT i.num_reporte, i.tipo_incidencia, i.nivel, i.estado_reporte, i.fecha_hora_deteccion,
       i.fecha_estimada_resolucion, i.fecha_prorroga,
       CASE WHEN i.estado_reporte = 'preliminar' THEN 'pendiente de verificación'
            ELSE 'vencida sin prórroga' END AS motivo,
       GREATEST(0, CURRENT_DATE - COALESCE(i.fecha_prorroga, i.fecha_estimada_resolucion)::DATE) AS dias_atraso
  FROM incidencia i
 WHERE i.estado_reporte = 'preliminar'
    OR (i.estado_reporte = 'activo' AND CURRENT_TIMESTAMP > COALESCE(i.fecha_prorroga, i.fecha_estimada_resolucion));

-- PN-12: hitos que comparten la misma coordenada (mismo edificio, distintos niveles).
-- (Autor: Salome Alburjas)
CREATE OR REPLACE VIEW v_hitos_misma_coordenada AS
SELECT u.latitud, u.longitud, u.elevacion, count(*) AS n_hitos,
       string_agg(h.nombre, '; ' ORDER BY h.nombre) AS hitos
  FROM hito h JOIN ubicacion u ON u.id_ubicacion = h.id_ubicacion
 GROUP BY u.latitud, u.longitud, u.elevacion
HAVING count(*) > 1;

-- VA-07: mapa de calor de afluencia (visitas y credenciales canjeadas por estado y mes).
-- (Autor: Salome Alburjas)
CREATE OR REPLACE VIEW v_afluencia_mensual AS
SELECT nombre_estado, mes, sum(visitas)::BIGINT AS visitas, sum(canjes)::BIGINT AS canjes
  FROM (
    SELECT e.nombre_estado, date_trunc('month', v.fecha_hora_paso)::DATE AS mes, 1 AS visitas, 0 AS canjes
      FROM visita_hito v JOIN hito h ON h.id_hito = v.id_hito JOIN estado e ON e.id_estado = h.id_estado
    UNION ALL
    SELECT e.nombre_estado, date_trunc('month', c.fecha_hora_canje)::DATE, 0, 1
      FROM credencial c JOIN hito h ON h.id_hito = c.id_hito JOIN estado e ON e.id_estado = h.id_estado
     WHERE c.estado_credencial = 'canjeado'
  ) x
 GROUP BY nombre_estado, mes;

-- ---------------------------------------------------------------------
-- Privilegios de las vistas
-- ---------------------------------------------------------------------
GRANT SELECT ON v_hito_ficha, v_ruta_resumen, v_evaluaciones_ruta, v_ruta_semaforo,
                v_ruta_accesible, v_hitos_misma_coordenada
    TO rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;
GRANT SELECT ON v_incidencias_pendientes, v_afluencia_mensual TO rol_admin, rol_funcionario;
