-- =====================================================================
-- RutasVenezuela - Script 11: datos de prueba - visitas, recorridos, evaluaciones y credenciales
-- Volumen: 180 visitas, 100 recorridos, ~190 evaluaciones y 100 credenciales, generados de forma
-- determinista (sin azar) a partir de los usuarios, hitos, rutas y servicios ya cargados.
-- Todos respetan las reglas de integridad (triggers incluidos): solo evalua quien visito o
-- completo el recorrido; las credenciales canjeadas lo estan en horario y el dia programado.
-- Autoria: Salome Alburjas.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- Visitas a hitos (180) y sus evaluaciones
-- ---------------------------------------------------------------------
INSERT INTO visita_hito (id_visita, id_visitante, id_hito, fecha_hora_paso, verificada)
SELECT i,
       29 + (i * 7) % 60,
       1 + (i * 11 + 5) % 72,
       TIMESTAMP '2026-09-05 08:00' + ((i * 53) % 85) * INTERVAL '1 day' + ((i * 37) % 10) * INTERVAL '1 hour',
       (i % 6 <> 0)
  FROM generate_series(1, 180) AS i;

INSERT INTO evaluacion_exp (id_evaluacion, codigo_resena, id_visitante, tipo_evaluacion, id_visita,
                            calificacion, indice_seguridad, fecha_emision, opinion)
SELECT v.id_visita, 'RV-' || lpad(v.id_visita::TEXT, 4, '0'), v.id_visitante, 'hito', v.id_visita,
       CASE WHEN v.id_visita % 9 = 0 THEN 2 WHEN v.id_visita % 7 = 0 THEN 3
            WHEN v.id_visita % 2 = 0 THEN 5 ELSE 4 END,
       3 + (v.id_visita % 3),
       v.fecha_hora_paso + INTERVAL '1 day',
       (ARRAY['Un lugar imperdible, muy bien conservado.',
              'Hermoso, pero falta señalización para llegar.',
              'La atención del personal fue excelente.',
              'Vale la pena ir temprano para evitar la multitud.',
              'Me gustaría que tuviera más información histórica.',
              'Ideal para ir en familia.',
              'Se siente seguro y bien cuidado.',
              'Faltan baños y lugares para sentarse.'])[1 + v.id_visita % 8]
  FROM visita_hito v
 WHERE v.verificada AND v.id_visita % 3 <> 0;

-- ---------------------------------------------------------------------
-- Recorridos realizados (100) y evaluaciones de rutas
-- ---------------------------------------------------------------------
INSERT INTO recorrido_realizado (id_recorrido, id_visitante, id_ruta, fecha_hora_inicio, fecha_hora_fin,
                                 estado_recorrido, verificado)
SELECT x.j, x.visitante, x.ruta, x.inicio,
       CASE WHEN x.estado = 'completado' THEN x.inicio + r.duracion_min * INTERVAL '1 minute' END,
       x.estado,
       (x.estado = 'completado' AND x.j % 8 <> 0)
  FROM (
    SELECT j, 29 + (j * 5) % 60 AS visitante, 1 + (j * 7 + 3) % 15 AS ruta,
           TIMESTAMP '2026-09-10 09:00' + ((j * 41) % 80) * INTERVAL '1 day' AS inicio,
           CASE WHEN j % 5 = 0 THEN 'cancelado' WHEN j % 7 = 0 THEN 'en curso' ELSE 'completado' END AS estado
      FROM generate_series(1, 100) AS j
  ) x JOIN ruta r ON r.id_ruta = x.ruta;

INSERT INTO evaluacion_exp (id_evaluacion, codigo_resena, id_visitante, tipo_evaluacion, id_recorrido,
                            calificacion, indice_seguridad, fecha_emision, opinion)
SELECT 1000 + rr.id_recorrido, 'RR-' || lpad(rr.id_recorrido::TEXT, 4, '0'), rr.id_visitante, 'ruta', rr.id_recorrido,
       3 + (rr.id_recorrido + rr.id_ruta) % 3,
       2 + (rr.id_recorrido + rr.id_ruta * 2) % 4,
       rr.fecha_hora_fin + INTERVAL '1 day',
       (ARRAY['Recorrido muy bien organizado y con buen guía.',
              'La ruta es hermosa, pero hay tramos con poca iluminación.',
              'Excelente relación entre tiempo y atractivos visitados.',
              'Algunas paradas estaban cerradas; avisen antes.',
              'Muy recomendable para quienes visitan por primera vez.',
              'Me sentí seguro todo el tiempo.'])[1 + rr.id_recorrido % 6]
  FROM recorrido_realizado rr
 WHERE rr.verificado AND rr.estado_recorrido = 'completado' AND rr.id_recorrido % 2 = 0;

-- ---------------------------------------------------------------------
-- Credenciales digitales (100): de hitos con horario y de servicios
-- ---------------------------------------------------------------------
INSERT INTO credencial (codigo_verificacion, fecha_hora_programada, monto_abonado, cantidad_beneficiarios,
                        fecha_hora_canje, estado_credencial, id_visitante, id_validador, tipo_objeto,
                        id_hito, id_servicio)
SELECT 'CR-' || lpad(c.k::TEXT, 5, '0'), c.prog, c.monto, c.benef,
       CASE WHEN c.estado = 'canjeado' THEN c.prog + INTERVAL '15 minutes' END,
       c.estado, c.visitante, c.validador, c.tipo, c.id_hito, c.id_servicio
  FROM (
    SELECT b.*,
           CASE WHEN b.prog < TIMESTAMP '2026-12-01' THEN
                    CASE b.k % 4 WHEN 0 THEN 'cancelado' WHEN 1 THEN 'canjeado' WHEN 2 THEN 'canjeado' ELSE 'vencido' END
                ELSE CASE WHEN b.k % 9 = 0 THEN 'cancelado' ELSE 'emitido' END END AS estado
      FROM (
        SELECT k,
               29 + (k * 3) % 60 AS visitante,
               CASE WHEN k % 3 = 0 THEN 'servicio' ELSE 'hito' END AS tipo,
               TIMESTAMP '2026-10-01 10:00' + ((k * 13) % 92) * INTERVAL '1 day' + (k % 5) * INTERVAL '1 hour' AS prog,
               CASE WHEN k % 3 = 0 THEN 5 + (k % 10) * 4 ELSE (k % 4) * 3 END::NUMERIC AS monto,
               1 + k % 5 AS benef,
               CASE WHEN k % 3 <> 0 THEN h.hitos[1 + (k * 5) % cardinality(h.hitos)] END AS id_hito,
               s.id_servicio,
               CASE WHEN k % 3 = 0 THEN s.id_comercio ELSE 19 + k % 10 END AS validador
          FROM generate_series(1, 100) AS k
         CROSS JOIN (SELECT array_agg(id_hito ORDER BY id_hito) AS hitos FROM hito WHERE NOT libre_acceso) h
          LEFT JOIN servicio s ON k % 3 = 0 AND s.id_servicio = 1 + (k * 7) % 24
      ) b
  ) c;

COMMIT;
