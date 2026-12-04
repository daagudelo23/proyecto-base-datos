-- =====================================================================
-- RutasVenezuela - Script 12: MODULO DE SALOME (Territorio y Categorias) - parte de base de datos
-- (Autor: Salome Alburjas)
-- Se ejecuta despues de los scripts 01 a 11 (ver db/ejecutar_scripts.sh o .ps1). Se puede repetir.
--
-- resumen_conservacion_por_estado(p_id_estado)
--   Para cada estado federal devuelve cuantos hitos tiene en total y cuantos hay en cada estado operativo
--   (disponible, en restauracion, clausurado temporalmente, cerrado permanentemente), mas el porcentaje de
--   hitos disponibles. Usa LEFT JOIN para que tambien salgan los estados que no tienen hitos (con ceros).
--   count(...) FILTER (WHERE ...) cuenta solo las filas que cumplen la condicion, en una sola pasada.
--   Con p_id_estado se devuelve un solo estado; sin parametro, todos, ordenados por nombre.
--   Solo la ejecutan rol_admin y rol_funcionario (institucion).
-- =====================================================================
CREATE OR REPLACE FUNCTION resumen_conservacion_por_estado(p_id_estado INTEGER DEFAULT NULL)
RETURNS TABLE (id_estado INTEGER, estado VARCHAR, total_hitos BIGINT, disponibles BIGINT,
               en_restauracion BIGINT, clausurados_temporalmente BIGINT,
               cerrados_permanentemente BIGINT, porcentaje_disponible NUMERIC)
LANGUAGE plpgsql STABLE AS $$
BEGIN
    RETURN QUERY
    SELECT es.id_estado, es.nombre_estado,
           count(h.id_hito),
           count(h.id_hito) FILTER (WHERE h.estado_operativo = 'disponible'),
           count(h.id_hito) FILTER (WHERE h.estado_operativo = 'en restauración'),
           count(h.id_hito) FILTER (WHERE h.estado_operativo = 'clausurado temporalmente'),
           count(h.id_hito) FILTER (WHERE h.estado_operativo = 'cerrado permanentemente'),
           CASE WHEN count(h.id_hito) = 0 THEN 0::NUMERIC
                ELSE round(100.0 * count(h.id_hito) FILTER (WHERE h.estado_operativo = 'disponible')
                           / count(h.id_hito), 1) END
      FROM estado es
      LEFT JOIN hito h ON h.id_estado = es.id_estado
     WHERE p_id_estado IS NULL OR es.id_estado = p_id_estado
     GROUP BY es.id_estado, es.nombre_estado
     ORDER BY es.nombre_estado;
END $$;

-- En PostgreSQL toda funcion nueva se puede ejecutar por todos: se revoca de forma explicita.
REVOKE ALL ON FUNCTION resumen_conservacion_por_estado(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION resumen_conservacion_por_estado(INTEGER) TO rol_admin, rol_funcionario;
