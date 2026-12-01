-- =====================================================================
-- RutasVenezuela - Script 99: despues de cargar los datos
--  1) Ajusta las secuencias (los scripts de datos usan ids explicitos).
--  2) Aplica el INDICE DE AGRUPAMIENTO (clustering): reordena fisicamente la tabla segun un
--     campo que no es la clave primaria, para que las filas con el mismo valor queden contiguas.
--  3) Actualiza las estadisticas del optimizador.
-- Autoria: Daniel Agudelo.
-- =====================================================================

-- 1) Secuencias: la proxima fila nueva toma el id siguiente al maximo cargado
DO $$
DECLARE c RECORD;
BEGIN
    FOR c IN SELECT table_name, column_name FROM information_schema.columns
              WHERE table_schema = 'public' AND is_identity = 'YES' LOOP
        EXECUTE format('SELECT setval(pg_get_serial_sequence(%L, %L), COALESCE((SELECT max(%I) FROM %I), 0) + 1, false)',
                       c.table_name, c.column_name, c.column_name, c.table_name);
    END LOOP;
END $$;

-- 2) Clustering: hitos agrupados por territorio (estado, municipio, parroquia, nombre) y
--    visitas agrupadas por hito y fecha. Se mantiene hasta la siguiente carga masiva.
CLUSTER hito        USING uq_hito_natural;
CLUSTER visita_hito USING idx_visita_hito;

-- 3) Estadisticas
ANALYZE;
