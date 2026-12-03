-- =====================================================================
-- RutasVenezuela - Script 02: funciones, procedimientos y triggers (PL/pgSQL)
-- Requiere haber ejecutado antes db/01_crear_tablas.sql
--
-- Aqui van las reglas de integridad que un constraint simple no puede expresar
-- (Entrega 1, secciones 5 y 6). Cada bloque indica la regla que automatiza.
--
-- IMPORTANTE: las reglas "al menos uno" (RR-01, RR-11, RR-21, RR-25, RR-36,
-- RR-39, E.8, E.10, E.12, E.19) son triggers DIFERIDOS: se comprueban al
-- COMMIT. Por eso el objeto padre y sus hijos obligatorios se insertan dentro
-- de una misma transaccion (BEGIN; ...; COMMIT;).
--
-- Autoria: ajustar los comentarios "Autor:" a la realidad del equipo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. FUNCIONES AUXILIARES  (Autor: Daniel Agudelo)
-- ---------------------------------------------------------------------

-- Indica si una hora cae dentro de un horario (soporta horarios que cruzan medianoche).
CREATE OR REPLACE FUNCTION hora_en_rango(p_hora TIME, p_apertura TIME, p_cierre TIME)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN p_apertura <= p_cierre
                THEN p_hora BETWEEN p_apertura AND p_cierre
                ELSE p_hora >= p_apertura OR p_hora <= p_cierre
           END;
$$;

-- RR-20: una parada solo puede ofrecerse como transbordo si su via no tiene
-- cierre total por mantenimiento.
CREATE OR REPLACE FUNCTION parada_disponible_transbordo(p_cod VARCHAR)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
    SELECT COALESCE(
        (SELECT v.condicion <> 'cierre total por mantenimiento'
           FROM parada_transporte p JOIN via v ON v.id_via = p.id_via
          WHERE p.cod_parada = p_cod), FALSE);
$$;

-- D.5: una incidencia activa solo es vigente mientras no se supere la fecha
-- estimada de resolucion (o la de prorroga autorizada).
CREATE OR REPLACE FUNCTION incidencia_vigente(p_num INTEGER)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
    SELECT COALESCE(
        (SELECT estado_reporte = 'activo'
                AND CURRENT_TIMESTAMP <= COALESCE(fecha_prorroga, fecha_estimada_resolucion)
           FROM incidencia WHERE num_reporte = p_num), FALSE);
$$;

CREATE OR REPLACE VIEW v_incidencias_activas AS
    SELECT * FROM incidencia WHERE incidencia_vigente(num_reporte);

CREATE OR REPLACE VIEW v_parada_transbordo AS
    SELECT p.*, parada_disponible_transbordo(p.cod_parada) AS disponible_transbordo
      FROM parada_transporte p;

-- ---------------------------------------------------------------------
-- 2. REGLAS "AL MENOS UNO" / TOTALIDAD  (triggers diferidos, se validan al COMMIT)
--    Cada funcion recibe como argumento el nombre de la columna con el id del padre.
-- ---------------------------------------------------------------------

-- RR-01: todo estado tiene al menos un municipio.   (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_chk_estado_municipio() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM estado WHERE id_estado = v_id)
       AND NOT EXISTS (SELECT 1 FROM municipio WHERE id_estado = v_id) THEN
        RAISE EXCEPTION 'RR-01: el estado % debe tener al menos un municipio', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_estado_municipio AFTER INSERT ON estado
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_estado_municipio('id_estado');
CREATE CONSTRAINT TRIGGER trg_estado_municipio_del AFTER DELETE ON municipio
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_estado_municipio('id_estado');

-- RR-11 / E.3: todo hito pertenece al menos a una categoria.   (Autor: Daniel Agudelo)
-- (La otra mitad de RR-11, "toda categoria clasifica un hito", no se impone para poder
--  registrar categorias nuevas antes de asignarlas; ver docs/decisiones_diseno.md)
CREATE OR REPLACE FUNCTION fn_chk_hito_categoria() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM hito WHERE id_hito = v_id)
       AND NOT EXISTS (SELECT 1 FROM clasifica_hito WHERE id_hito = v_id) THEN
        RAISE EXCEPTION 'RR-11: el hito % debe pertenecer al menos a una categoria', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_hito_categoria AFTER INSERT ON hito
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_hito_categoria('id_hito');
CREATE CONSTRAINT TRIGGER trg_hito_categoria_del AFTER DELETE ON clasifica_hito
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_hito_categoria('id_hito');

-- RR-21 + RR-25 + E.5: toda ruta es Fija o Dinamica (exactamente una), y tiene al menos
-- un elemento de itinerario, un tramo de via y una categoria.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_chk_ruta_completa() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_ruta = v_id) THEN RETURN NULL; END IF;

    IF (SELECT (SELECT count(*) FROM ruta_fija WHERE id_ruta = v_id)
             + (SELECT count(*) FROM ruta_dinamica WHERE id_ruta = v_id)) <> 1 THEN
        RAISE EXCEPTION 'RR-21: la ruta % debe ser exactamente de tipo Fija o Dinamica', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM item_itinerario WHERE id_ruta = v_id) THEN
        RAISE EXCEPTION 'RR-25: la ruta % debe tener al menos un elemento de itinerario', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM tramo_ruta WHERE id_ruta = v_id) THEN
        RAISE EXCEPTION 'RR-25: la ruta % debe tener al menos un tramo de via', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM clasifica_ruta WHERE id_ruta = v_id) THEN
        RAISE EXCEPTION 'E.5: la ruta % debe pertenecer al menos a una categoria', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_ruta_completa AFTER INSERT ON ruta
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');
CREATE CONSTRAINT TRIGGER trg_ruta_completa_fija AFTER DELETE ON ruta_fija
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');
CREATE CONSTRAINT TRIGGER trg_ruta_completa_din AFTER DELETE ON ruta_dinamica
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');
CREATE CONSTRAINT TRIGGER trg_ruta_completa_item AFTER DELETE ON item_itinerario
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');
CREATE CONSTRAINT TRIGGER trg_ruta_completa_tramo AFTER DELETE ON tramo_ruta
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');
CREATE CONSTRAINT TRIGGER trg_ruta_completa_cat AFTER DELETE ON clasifica_ruta
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_ruta_completa('id_ruta');

-- RR-36 / C.5: toda incidencia afecta a un hito O a una via (exactamente uno). (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_chk_incidencia_objeto() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM incidencia WHERE num_reporte = v_id)
       AND (SELECT (SELECT count(*) FROM incidencia_hito WHERE num_reporte = v_id)
                 + (SELECT count(*) FROM incidencia_via  WHERE num_reporte = v_id)) <> 1 THEN
        RAISE EXCEPTION 'RR-36: la incidencia % debe afectar exactamente a un hito o a una via', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_incidencia_objeto AFTER INSERT ON incidencia
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_incidencia_objeto('num_reporte');
CREATE CONSTRAINT TRIGGER trg_incidencia_objeto_h AFTER INSERT OR DELETE ON incidencia_hito
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_incidencia_objeto('num_reporte');
CREATE CONSTRAINT TRIGGER trg_incidencia_objeto_v AFTER INSERT OR DELETE ON incidencia_via
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_incidencia_objeto('num_reporte');

-- RR-39 / C.2: todo usuario tiene exactamente un perfil.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_chk_usuario_perfil() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM usuario WHERE id_usuario = v_id)
       AND (SELECT (SELECT count(*) FROM visitante   WHERE id_usuario = v_id)
                 + (SELECT count(*) FROM guia        WHERE id_usuario = v_id)
                 + (SELECT count(*) FROM comercio    WHERE id_usuario = v_id)
                 + (SELECT count(*) FROM institucion WHERE id_usuario = v_id)) <> 1 THEN
        RAISE EXCEPTION 'RR-39: el usuario % debe tener exactamente un perfil (visitante, guia, comercio o institucion)', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_usuario_perfil AFTER INSERT ON usuario
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_usuario_perfil('id_usuario');
CREATE CONSTRAINT TRIGGER trg_usuario_perfil_vis AFTER DELETE ON visitante
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_usuario_perfil('id_usuario');
CREATE CONSTRAINT TRIGGER trg_usuario_perfil_gui AFTER DELETE ON guia
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_usuario_perfil('id_usuario');
CREATE CONSTRAINT TRIGGER trg_usuario_perfil_com AFTER DELETE ON comercio
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_usuario_perfil('id_usuario');
CREATE CONSTRAINT TRIGGER trg_usuario_perfil_ins AFTER DELETE ON institucion
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_usuario_perfil('id_usuario');

-- E.8: toda via admite al menos una modalidad de desplazamiento.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_chk_via_modalidad() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM via WHERE id_via = v_id)
       AND NOT EXISTS (SELECT 1 FROM admite_via WHERE id_via = v_id) THEN
        RAISE EXCEPTION 'E.8: la via % debe admitir al menos una modalidad de desplazamiento', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_via_modalidad AFTER INSERT ON via
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_via_modalidad('id_via');
CREATE CONSTRAINT TRIGGER trg_via_modalidad_del AFTER DELETE ON admite_via
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_via_modalidad('id_via');

-- E.10: toda ruta dinamica indica al menos una modalidad preferida.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_chk_dinamica_modalidad() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM ruta_dinamica WHERE id_ruta = v_id)
       AND NOT EXISTS (SELECT 1 FROM prefiere_modalidad WHERE id_ruta = v_id) THEN
        RAISE EXCEPTION 'E.10: la ruta dinamica % debe tener al menos una modalidad preferida', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_dinamica_modalidad AFTER INSERT ON ruta_dinamica
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_dinamica_modalidad('id_ruta');
CREATE CONSTRAINT TRIGGER trg_dinamica_modalidad_del AFTER DELETE ON prefiere_modalidad
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_dinamica_modalidad('id_ruta');

-- E.12: todo guia domina al menos un idioma.   (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_chk_guia_idioma() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM guia WHERE id_usuario = v_id)
       AND NOT EXISTS (SELECT 1 FROM guia_idioma WHERE id_usuario = v_id) THEN
        RAISE EXCEPTION 'E.12: el guia % debe dominar al menos un idioma', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_guia_idioma AFTER INSERT ON guia
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_guia_idioma('id_usuario');
CREATE CONSTRAINT TRIGGER trg_guia_idioma_del AFTER DELETE ON guia_idioma
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_guia_idioma('id_usuario');

-- E.19: toda experiencia incluye al menos un hito o un servicio.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_chk_experiencia_contenido() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_id INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN v_id := (to_jsonb(OLD) ->> TG_ARGV[0])::INTEGER;
    ELSE v_id := (to_jsonb(NEW) ->> TG_ARGV[0])::INTEGER; END IF;
    IF EXISTS (SELECT 1 FROM experiencia WHERE id_experiencia = v_id)
       AND NOT EXISTS (SELECT 1 FROM experiencia_hito WHERE id_experiencia = v_id)
       AND NOT EXISTS (SELECT 1 FROM experiencia_servicio WHERE id_experiencia = v_id) THEN
        RAISE EXCEPTION 'E.19: la experiencia % debe incluir al menos un hito o un servicio', v_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_experiencia_contenido AFTER INSERT ON experiencia
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_experiencia_contenido('id_experiencia');
CREATE CONSTRAINT TRIGGER trg_experiencia_contenido_h AFTER DELETE ON experiencia_hito
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_experiencia_contenido('id_experiencia');
CREATE CONSTRAINT TRIGGER trg_experiencia_contenido_s AFTER DELETE ON experiencia_servicio
    DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_chk_experiencia_contenido('id_experiencia');

-- ---------------------------------------------------------------------
-- 3. DISJUNCION DE ESPECIALIZACIONES (se rechaza al insertar, no al COMMIT)
-- ---------------------------------------------------------------------

-- RR-21 / C.1: una ruta no puede ser fija y dinamica a la vez.   (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_excl_ruta() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF (TG_TABLE_NAME = 'ruta_fija'     AND EXISTS (SELECT 1 FROM ruta_dinamica WHERE id_ruta = NEW.id_ruta))
    OR (TG_TABLE_NAME = 'ruta_dinamica' AND EXISTS (SELECT 1 FROM ruta_fija     WHERE id_ruta = NEW.id_ruta)) THEN
        RAISE EXCEPTION 'RR-21: la ruta % no puede ser fija y dinamica a la vez', NEW.id_ruta
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_excl_ruta_fija BEFORE INSERT ON ruta_fija
    FOR EACH ROW EXECUTE FUNCTION fn_excl_ruta();
CREATE TRIGGER trg_excl_ruta_dinamica BEFORE INSERT ON ruta_dinamica
    FOR EACH ROW EXECUTE FUNCTION fn_excl_ruta();

-- RR-39 / C.2: un usuario no puede tener dos perfiles.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_excl_perfil() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF (TG_TABLE_NAME <> 'visitante'   AND EXISTS (SELECT 1 FROM visitante   WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'guia'        AND EXISTS (SELECT 1 FROM guia        WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'comercio'    AND EXISTS (SELECT 1 FROM comercio    WHERE id_usuario = NEW.id_usuario))
    OR (TG_TABLE_NAME <> 'institucion' AND EXISTS (SELECT 1 FROM institucion WHERE id_usuario = NEW.id_usuario)) THEN
        RAISE EXCEPTION 'RR-39: el usuario % ya tiene otro perfil', NEW.id_usuario
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_excl_perfil_vis BEFORE INSERT ON visitante   FOR EACH ROW EXECUTE FUNCTION fn_excl_perfil();
CREATE TRIGGER trg_excl_perfil_gui BEFORE INSERT ON guia        FOR EACH ROW EXECUTE FUNCTION fn_excl_perfil();
CREATE TRIGGER trg_excl_perfil_com BEFORE INSERT ON comercio    FOR EACH ROW EXECUTE FUNCTION fn_excl_perfil();
CREATE TRIGGER trg_excl_perfil_ins BEFORE INSERT ON institucion FOR EACH ROW EXECUTE FUNCTION fn_excl_perfil();

-- RR-36 / C.5: una incidencia no puede afectar a hito y via a la vez.   (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_excl_incidencia() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF (TG_TABLE_NAME = 'incidencia_hito' AND EXISTS (SELECT 1 FROM incidencia_via  WHERE num_reporte = NEW.num_reporte))
    OR (TG_TABLE_NAME = 'incidencia_via'  AND EXISTS (SELECT 1 FROM incidencia_hito WHERE num_reporte = NEW.num_reporte)) THEN
        RAISE EXCEPTION 'RR-36: la incidencia % no puede afectar a un hito y a una via a la vez', NEW.num_reporte
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_excl_incidencia_h BEFORE INSERT ON incidencia_hito
    FOR EACH ROW EXECUTE FUNCTION fn_excl_incidencia();
CREATE TRIGGER trg_excl_incidencia_v BEFORE INSERT ON incidencia_via
    FOR EACH ROW EXECUTE FUNCTION fn_excl_incidencia();

-- ---------------------------------------------------------------------
-- 4. REGLAS DE NEGOCIO
-- ---------------------------------------------------------------------

-- RR-20: una parada no puede entrar a un itinerario (transbordo) si su via esta cerrada
-- totalmente por mantenimiento.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_item_parada_transbordo() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.tipo_item = 'parada' AND NOT parada_disponible_transbordo(NEW.cod_parada) THEN
        RAISE EXCEPTION 'RR-20: la parada % no puede ofrecerse como transbordo: su via tiene cierre total por mantenimiento',
            NEW.cod_parada USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_item_parada_transbordo BEFORE INSERT OR UPDATE ON item_itinerario
    FOR EACH ROW EXECUTE FUNCTION fn_item_parada_transbordo();

-- F.1, F.2, F.3, D.5: flujo de incidencias.   (Autor: Salome Alburjas)
--  * Reporte de visitante o guia: siempre entra como 'preliminar', sin verificar ni cerrar.
--  * Reporte creado por una institucion ya activo: queda verificado por ella misma.
--  * Una incidencia resuelta (cierre institucional) ya no se modifica.
--  * No se activa una incidencia cuya fecha estimada (o prorroga) ya vencio.
CREATE OR REPLACE FUNCTION fn_incidencia_reglas() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF EXISTS (SELECT 1 FROM visitante WHERE id_usuario = NEW.id_usuario_genera)
        OR EXISTS (SELECT 1 FROM guia      WHERE id_usuario = NEW.id_usuario_genera) THEN
            NEW.estado_reporte := 'preliminar';
            NEW.id_inst_verifica := NULL;
            NEW.id_inst_cierra := NULL;
        ELSIF EXISTS (SELECT 1 FROM institucion WHERE id_usuario = NEW.id_usuario_genera)
              AND NEW.estado_reporte <> 'preliminar' AND NEW.id_inst_verifica IS NULL THEN
            NEW.id_inst_verifica := NEW.id_usuario_genera;
        END IF;
    ELSE
        IF OLD.estado_reporte = 'resuelto' THEN
            RAISE EXCEPTION 'F.3: la incidencia % ya fue cerrada por una autoridad y no puede modificarse', OLD.num_reporte
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.estado_reporte = 'activo' AND OLD.estado_reporte <> 'activo'
           AND CURRENT_TIMESTAMP > COALESCE(NEW.fecha_prorroga, NEW.fecha_estimada_resolucion) THEN
            RAISE EXCEPTION 'D.5: la incidencia % superó su fecha estimada de resolución sin prórroga y no puede activarse', OLD.num_reporte
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_incidencia_reglas BEFORE INSERT OR UPDATE ON incidencia
    FOR EACH ROW EXECUTE FUNCTION fn_incidencia_reglas();

-- RR-46, RR-50, D.6, D.7: reglas de las credenciales.   (Autor: Daniel Agudelo)
--  * El validador es un comercio o un guia.
--  * Canje unico: una credencial canjeada no cambia mas.
--  * Solo se canjea una credencial 'emitido', el dia programado y dentro del horario
--    autorizado del hito (si no es de libre acceso) o del comercio que presta el servicio.
CREATE OR REPLACE FUNCTION fn_credencial_reglas() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_libre BOOLEAN; v_apertura TIME; v_cierre TIME;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM comercio WHERE id_usuario = NEW.id_validador)
       AND NOT EXISTS (SELECT 1 FROM guia WHERE id_usuario = NEW.id_validador) THEN
        RAISE EXCEPTION 'RR-46: el validador % debe ser un comercio o un guia', NEW.id_validador
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF OLD.fecha_hora_canje IS NOT NULL
           AND (NEW.fecha_hora_canje IS DISTINCT FROM OLD.fecha_hora_canje
                OR NEW.estado_credencial <> OLD.estado_credencial) THEN
            RAISE EXCEPTION 'D.7: la credencial % ya fue canjeada y solo puede canjearse una vez', OLD.codigo_verificacion
                USING ERRCODE = 'check_violation';
        END IF;
        IF OLD.estado_credencial IN ('cancelado', 'vencido')
           AND NEW.estado_credencial <> OLD.estado_credencial THEN
            RAISE EXCEPTION 'la credencial % esta % y no puede reactivarse', OLD.codigo_verificacion, OLD.estado_credencial
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW.fecha_hora_canje IS NOT NULL
       AND (TG_OP = 'INSERT' OR OLD.fecha_hora_canje IS NULL) THEN
        IF TG_OP = 'UPDATE' AND OLD.estado_credencial <> 'emitido' THEN
            RAISE EXCEPTION 'RR-50: solo puede canjearse una credencial en estado emitido (la % esta %)',
                OLD.codigo_verificacion, OLD.estado_credencial USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.fecha_hora_canje::DATE <> NEW.fecha_hora_programada::DATE THEN
            RAISE EXCEPTION 'RR-50: la credencial % solo puede canjearse el dia programado', NEW.codigo_verificacion
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.tipo_objeto = 'hito' THEN
            SELECT libre_acceso, hora_apertura, hora_cierre INTO v_libre, v_apertura, v_cierre
              FROM hito WHERE id_hito = NEW.id_hito;
            IF NOT v_libre AND NOT hora_en_rango(NEW.fecha_hora_canje::TIME, v_apertura, v_cierre) THEN
                RAISE EXCEPTION 'D.6: el canje de la credencial % esta fuera del horario autorizado del hito (% - %)',
                    NEW.codigo_verificacion, v_apertura, v_cierre USING ERRCODE = 'check_violation';
            END IF;
        ELSE
            SELECT c.hora_apertura, c.hora_cierre INTO v_apertura, v_cierre
              FROM servicio s JOIN comercio c ON c.id_usuario = s.id_comercio
             WHERE s.id_servicio = NEW.id_servicio;
            IF NOT hora_en_rango(NEW.fecha_hora_canje::TIME, v_apertura, v_cierre) THEN
                RAISE EXCEPTION 'D.6: el canje de la credencial % esta fuera del horario autorizado del servicio (% - %)',
                    NEW.codigo_verificacion, v_apertura, v_cierre USING ERRCODE = 'check_violation';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_credencial_reglas BEFORE INSERT OR UPDATE ON credencial
    FOR EACH ROW EXECUTE FUNCTION fn_credencial_reglas();

-- RR-44, D.8, D.9: solo evalua quien realmente visito el hito o completo la ruta.
-- (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_evaluacion_reglas() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_visitante INTEGER; v_ok BOOLEAN; v_fecha TIMESTAMP; v_estado VARCHAR;
BEGIN
    IF NEW.tipo_evaluacion = 'hito' THEN
        SELECT id_visitante, verificada, fecha_hora_paso INTO v_visitante, v_ok, v_fecha
          FROM visita_hito WHERE id_visita = NEW.id_visita;
        IF v_visitante IS DISTINCT FROM NEW.id_visitante THEN
            RAISE EXCEPTION 'RR-44: la visita % no pertenece al visitante %', NEW.id_visita, NEW.id_visitante
                USING ERRCODE = 'check_violation';
        END IF;
        IF NOT v_ok THEN
            RAISE EXCEPTION 'D.9: la visita % no esta verificada; no se puede evaluar el hito', NEW.id_visita
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.fecha_emision < v_fecha THEN
            RAISE EXCEPTION 'D.9: la evaluacion no puede ser anterior a la visita' USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        SELECT id_visitante, verificado, fecha_hora_fin, estado_recorrido INTO v_visitante, v_ok, v_fecha, v_estado
          FROM recorrido_realizado WHERE id_recorrido = NEW.id_recorrido;
        IF v_visitante IS DISTINCT FROM NEW.id_visitante THEN
            RAISE EXCEPTION 'D.8: el recorrido % no pertenece al visitante %', NEW.id_recorrido, NEW.id_visitante
                USING ERRCODE = 'check_violation';
        END IF;
        IF NOT v_ok OR v_estado <> 'completado' THEN
            RAISE EXCEPTION 'D.8: el recorrido % debe estar verificado y completado para evaluar la ruta', NEW.id_recorrido
                USING ERRCODE = 'check_violation';
        END IF;
        IF NEW.fecha_emision < v_fecha THEN
            RAISE EXCEPTION 'D.8: la evaluacion no puede ser anterior al fin del recorrido' USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    NEW.marca_recorrido := TRUE;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_evaluacion_reglas BEFORE INSERT OR UPDATE ON evaluacion_exp
    FOR EACH ROW EXECUTE FUNCTION fn_evaluacion_reglas();

-- RF-02: una categoria solo se renombra si no tiene hitos ni rutas asociados.
-- (Autor: Salome Alburjas)
CREATE OR REPLACE FUNCTION fn_categoria_renombrar() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM clasifica_hito WHERE id_cat = OLD.id_cat)
       OR EXISTS (SELECT 1 FROM clasifica_ruta WHERE id_cat = OLD.id_cat) THEN
        RAISE EXCEPTION 'RF-02: la categoria % tiene hitos o rutas asociados y no puede renombrarse', OLD.nombre
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_categoria_renombrar BEFORE UPDATE OF nombre ON categoria
    FOR EACH ROW WHEN (OLD.nombre IS DISTINCT FROM NEW.nombre)
    EXECUTE FUNCTION fn_categoria_renombrar();

-- REP-02: al cambiar el estado operativo de un hito se registra desde cuando rige.
-- (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION fn_hito_fecha_estado() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.fecha_estado_operativo := CURRENT_DATE;
    RETURN NEW;
END $$;
CREATE TRIGGER trg_hito_fecha_estado BEFORE UPDATE OF estado_operativo ON hito
    FOR EACH ROW WHEN (OLD.estado_operativo IS DISTINCT FROM NEW.estado_operativo)
    EXECUTE FUNCTION fn_hito_fecha_estado();

-- ---------------------------------------------------------------------
-- 5. PROCEDIMIENTOS Y FUNCIONES DE NEGOCIO (CRUD con baja logica)
-- ---------------------------------------------------------------------

-- RF-03: un hito que participa en rutas, credenciales u otros registros se da de baja
-- logicamente (cerrado permanentemente); si no, se borra fisicamente.   (Autor: Daniel Agudelo)
CREATE OR REPLACE PROCEDURE eliminar_hito(p_id_hito INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM hito WHERE id_hito = p_id_hito) THEN
        RAISE EXCEPTION 'No existe el hito %', p_id_hito;
    END IF;
    IF EXISTS (SELECT 1 FROM item_itinerario WHERE id_hito = p_id_hito)
       OR EXISTS (SELECT 1 FROM credencial WHERE id_hito = p_id_hito)
       OR EXISTS (SELECT 1 FROM visita_hito WHERE id_hito = p_id_hito)
       OR EXISTS (SELECT 1 FROM incidencia_hito WHERE id_hito = p_id_hito)
       OR EXISTS (SELECT 1 FROM experiencia_hito WHERE id_hito = p_id_hito) THEN
        UPDATE hito SET estado_operativo = 'cerrado permanentemente' WHERE id_hito = p_id_hito;
        RAISE NOTICE 'Hito % con uso registrado: baja logica (cerrado permanentemente)', p_id_hito;
    ELSE
        DELETE FROM clasifica_hito    WHERE id_hito = p_id_hito;
        DELETE FROM parada_cerca_hito WHERE id_hito = p_id_hito;
        DELETE FROM pto_anclaje       WHERE id_hito = p_id_hito;
        DELETE FROM actividad_cultural WHERE id_hito = p_id_hito;
        DELETE FROM hito              WHERE id_hito = p_id_hito;
        RAISE NOTICE 'Hito % eliminado fisicamente', p_id_hito;
    END IF;
END $$;

-- RF-06: una via con tramos, paradas o incidencias se da de baja logica (cerrada).
-- (Autor: Daniel Agudelo)
CREATE OR REPLACE PROCEDURE eliminar_via(p_id_via INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM via WHERE id_via = p_id_via) THEN
        RAISE EXCEPTION 'No existe la via %', p_id_via;
    END IF;
    IF EXISTS (SELECT 1 FROM tramo_ruta WHERE id_via = p_id_via)
       OR EXISTS (SELECT 1 FROM parada_transporte WHERE id_via = p_id_via)
       OR EXISTS (SELECT 1 FROM incidencia_via WHERE id_via = p_id_via) THEN
        UPDATE via SET estado_op = 'cerrada' WHERE id_via = p_id_via;
        RAISE NOTICE 'Via % con uso registrado: baja logica (cerrada)', p_id_via;
    ELSE
        DELETE FROM admite_via WHERE id_via = p_id_via;
        DELETE FROM via        WHERE id_via = p_id_via;
        RAISE NOTICE 'Via % eliminada fisicamente', p_id_via;
    END IF;
END $$;

-- RF-07: una parada incluida en un itinerario se da de baja logica (fuera de servicio).
-- (Autor: Salome Alburjas)
CREATE OR REPLACE PROCEDURE eliminar_parada(p_cod VARCHAR)
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM parada_transporte WHERE cod_parada = p_cod) THEN
        RAISE EXCEPTION 'No existe la parada %', p_cod;
    END IF;
    IF EXISTS (SELECT 1 FROM item_itinerario WHERE cod_parada = p_cod) THEN
        UPDATE parada_transporte SET estado_operativo = 'fuera de servicio' WHERE cod_parada = p_cod;
        RAISE NOTICE 'Parada % usada en itinerarios: baja logica (fuera de servicio)', p_cod;
    ELSE
        DELETE FROM parada_cerca_hito WHERE cod_parada = p_cod;
        DELETE FROM parada_transporte WHERE cod_parada = p_cod;
        RAISE NOTICE 'Parada % eliminada fisicamente', p_cod;
    END IF;
END $$;

-- RF-10: quitar un elemento del itinerario y recompactar el orden (1, 2, 3, ...).
-- (Autor: Daniel Agudelo)
CREATE OR REPLACE PROCEDURE quitar_item_itinerario(p_id_ruta INTEGER, p_orden INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE tramo_ruta SET orden_inicio = NULL WHERE id_ruta = p_id_ruta AND orden_inicio = p_orden;
    UPDATE tramo_ruta SET orden_fin    = NULL WHERE id_ruta = p_id_ruta AND orden_fin    = p_orden;
    UPDATE servicio_ruta SET cerca_de_orden = NULL WHERE id_ruta = p_id_ruta AND cerca_de_orden = p_orden;
    DELETE FROM item_itinerario WHERE id_ruta = p_id_ruta AND nro_orden = p_orden;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La ruta % no tiene un elemento en la posicion %', p_id_ruta, p_orden;
    END IF;
    -- Dos pasos para no chocar con la clave primaria (id_ruta, nro_orden)
    UPDATE item_itinerario SET nro_orden = nro_orden + 1000000
     WHERE id_ruta = p_id_ruta AND nro_orden > p_orden;
    UPDATE item_itinerario SET nro_orden = nro_orden - 1000001
     WHERE id_ruta = p_id_ruta AND nro_orden > 1000000;
END $$;

-- RF-08 / RF-09: eliminar una ruta con su itinerario, tramos y vinculos.
-- La elimina su dueno (guia de una ruta fija, visitante de una dinamica) o la institucion / el administrador.
-- Si la ruta tiene recorridos o experiencias asociados NO se elimina.
-- SECURITY DEFINER: borra tablas hijas sobre las que quien llama no tiene privilegios, por eso verifica
-- el permiso por su cuenta.   (Autor: Daniel Agudelo)
CREATE OR REPLACE PROCEDURE eliminar_ruta(p_id_ruta INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM ruta WHERE id_ruta = p_id_ruta) THEN
        RAISE EXCEPTION 'No existe la ruta %', p_id_ruta;
    END IF;
    IF NOT (current_setting('role', TRUE) IN ('rol_funcionario', 'rol_admin')
            OR EXISTS (SELECT 1 FROM ruta_fija      WHERE id_ruta = p_id_ruta AND id_guia      = usuario_actual())
            OR EXISTS (SELECT 1 FROM ruta_dinamica  WHERE id_ruta = p_id_ruta AND id_visitante = usuario_actual())) THEN
        RAISE EXCEPTION 'No tienes permiso para eliminar la ruta %', p_id_ruta USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF EXISTS (SELECT 1 FROM recorrido_realizado WHERE id_ruta = p_id_ruta)
       OR EXISTS (SELECT 1 FROM experiencia WHERE id_ruta = p_id_ruta) THEN
        RAISE EXCEPTION 'RF-08: la ruta % tiene recorridos o experiencias asociados y no puede eliminarse', p_id_ruta
            USING ERRCODE = 'check_violation';
    END IF;
    DELETE FROM servicio_ruta      WHERE id_ruta = p_id_ruta;
    DELETE FROM tramo_ruta         WHERE id_ruta = p_id_ruta;
    DELETE FROM item_itinerario    WHERE id_ruta = p_id_ruta;
    DELETE FROM clasifica_ruta     WHERE id_ruta = p_id_ruta;
    DELETE FROM prefiere_modalidad WHERE id_ruta = p_id_ruta;
    DELETE FROM ruta_fija          WHERE id_ruta = p_id_ruta;
    DELETE FROM ruta_dinamica      WHERE id_ruta = p_id_ruta;
    DELETE FROM ruta               WHERE id_ruta = p_id_ruta;
END $$;

-- Credenciales emitidas cuya fecha programada ya paso pasan a 'vencido'.
-- Devuelve cuantas se vencieron.   (Autor: Daniel Agudelo)
CREATE OR REPLACE FUNCTION vencer_credenciales() RETURNS INTEGER
LANGUAGE plpgsql AS $$
DECLARE v_n INTEGER;
BEGIN
    UPDATE credencial SET estado_credencial = 'vencido'
     WHERE estado_credencial = 'emitido' AND fecha_hora_programada::DATE < CURRENT_DATE;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RETURN v_n;
END $$;
