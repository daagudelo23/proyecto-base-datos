-- =====================================================================
-- RutasVenezuela - Script 03: seguridad logica (roles, cuentas, privilegios, RLS)
-- Requiere 01_crear_tablas.sql y 02_triggers.sql. Ejecutar como superusuario (postgres).
--
-- Modelo de seguridad
--   * ROLES (grupos, sin login): rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante.
--   * CUENTAS (con login): app_backend (la usa la API) y cuentas de demostracion u_*.
--   * La API se conecta como app_backend, autentica al usuario con autenticar_usuario(),
--     y luego ejecuta  SET ROLE rol_xxx  y  SET app.id_usuario = <id>  en cada transaccion.
--   * PRIVILEGIOS DE SISTEMA: CREATEROLE solo para rol_admin; CONNECT solo a los roles del sistema.
--   * PRIVILEGIOS SOBRE OBJETOS: GRANT por tabla, por columna y por procedimiento.
--   * SEGURIDAD POR FILAS (RLS): cada usuario ve/modifica solo sus propios registros privados.
--   * Contrasenas: se guardan con hash (pgcrypto, bcrypt); nunca en texto plano.
--
-- Autoria: Daniel Agudelo (DCL). Matriz de permisos: ver docs/matriz_permisos.md
-- =====================================================================

-- Las contrasenas de las cuentas u_* son SOLO de demostracion local. Cambiarlas en un despliegue real.

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- ---------------------------------------------------------------------
-- 1. LIMPIEZA (permite volver a ejecutar el script)
-- ---------------------------------------------------------------------
DO $$
DECLARE r TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['app_backend','u_admin','u_funcionario','u_guia','u_comercio','u_visitante',
                             'rol_admin','rol_funcionario','rol_guia','rol_comercio','rol_visitante'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('DROP OWNED BY %I', r);
            EXECUTE format('DROP ROLE %I', r);
        END IF;
    END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- 2. ROLES (privilegios de sistema)
-- ---------------------------------------------------------------------
CREATE ROLE rol_admin       NOLOGIN CREATEROLE;   -- administrador / soporte: gestiona cuentas
CREATE ROLE rol_funcionario NOLOGIN;              -- institucion / funcionario publico
CREATE ROLE rol_guia        NOLOGIN;              -- guia o baquiano
CREATE ROLE rol_comercio    NOLOGIN;              -- comercio aliado
CREATE ROLE rol_visitante   NOLOGIN;              -- turista / ciudadano

-- Cuenta de la API: sin privilegios propios; asume un rol con SET ROLE.
CREATE ROLE app_backend LOGIN PASSWORD 'app_backend_demo' NOINHERIT;
GRANT rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante
    TO app_backend WITH INHERIT FALSE, SET TRUE;

-- Cuentas de demostracion (una por rol) para la defensa
CREATE ROLE u_admin       LOGIN PASSWORD 'Demo-admin-1'       IN ROLE rol_admin;
CREATE ROLE u_funcionario LOGIN PASSWORD 'Demo-funcionario-1' IN ROLE rol_funcionario;
CREATE ROLE u_guia        LOGIN PASSWORD 'Demo-guia-1'        IN ROLE rol_guia;
CREATE ROLE u_comercio    LOGIN PASSWORD 'Demo-comercio-1'    IN ROLE rol_comercio;
CREATE ROLE u_visitante   LOGIN PASSWORD 'Demo-visitante-1'   IN ROLE rol_visitante;

-- Base de datos y esquema: nadie por defecto
DO $$ BEGIN
    EXECUTE format('REVOKE ALL ON DATABASE %I FROM PUBLIC', current_database());
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO app_backend, rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante',
                   current_database());
END $$;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_backend, rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;

-- ---------------------------------------------------------------------
-- 3. FUNCIONES DE SEGURIDAD
-- ---------------------------------------------------------------------

-- Usuario autenticado de la sesion (lo fija la API con SET app.id_usuario = N)
CREATE OR REPLACE FUNCTION usuario_actual() RETURNS INTEGER
LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('app.id_usuario', TRUE), '')::INTEGER;
$$;

-- Hash bcrypt de una contrasena (para cargas de datos y altas por el administrador)
CREATE OR REPLACE FUNCTION hash_clave(p_clave TEXT) RETURNS TEXT
LANGUAGE sql SECURITY DEFINER SET search_path = public, extensions AS $$
    SELECT crypt(p_clave, gen_salt('bf', 8));
$$;

-- Autenticacion: devuelve id y perfil si identificador + contrasena son correctos y la cuenta esta activa.
-- No revela si fallo el identificador o la contrasena (devuelve cero filas).
CREATE OR REPLACE FUNCTION autenticar_usuario(p_identificador VARCHAR, p_clave TEXT)
RETURNS TABLE (id_usuario INTEGER, perfil TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
    SELECT u.id_usuario,
           CASE WHEN EXISTS (SELECT 1 FROM visitante   x WHERE x.id_usuario = u.id_usuario) THEN 'visitante'
                WHEN EXISTS (SELECT 1 FROM guia        x WHERE x.id_usuario = u.id_usuario) THEN 'guia'
                WHEN EXISTS (SELECT 1 FROM comercio    x WHERE x.id_usuario = u.id_usuario) THEN 'comercio'
                WHEN EXISTS (SELECT 1 FROM institucion x WHERE x.id_usuario = u.id_usuario) THEN 'funcionario'
           END
      FROM usuario u
     WHERE u.identificador_acceso = p_identificador
       AND u.estado_cuenta = 'activa'
       AND u.clave_hash = crypt(p_clave, u.clave_hash);
$$;

-- Auto-registro de un visitante (usuario + perfil en una sola transaccion)
CREATE OR REPLACE FUNCTION registrar_visitante(
    p_identificador VARCHAR, p_correo VARCHAR, p_clave TEXT, p_tipo_documento VARCHAR,
    p_nombres VARCHAR, p_apellidos VARCHAR, p_pais VARCHAR, p_idioma VARCHAR,
    p_tlf_emergencia VARCHAR, p_grupo_sanguineo VARCHAR)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_id INTEGER;
BEGIN
    IF length(p_clave) < 8 THEN
        RAISE EXCEPTION 'La contrasena debe tener al menos 8 caracteres' USING ERRCODE = 'check_violation';
    END IF;
    INSERT INTO usuario (identificador_acceso, correo, clave_hash)
    VALUES (p_identificador, p_correo, crypt(p_clave, gen_salt('bf', 8)))
    RETURNING id_usuario INTO v_id;
    INSERT INTO visitante VALUES (v_id, p_tipo_documento, p_nombres, p_apellidos, p_pais,
                                  p_idioma, p_tlf_emergencia, p_grupo_sanguineo);
    RETURN v_id;
END $$;

-- Las funciones de integridad (triggers) corren con los derechos del propietario, para que
-- comprueben TODAS las filas aunque el usuario solo vea las suyas por RLS.
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
              WHERE p.pronamespace = 'public'::regnamespace AND p.proname LIKE 'fn\_%' LOOP
        EXECUTE format('ALTER FUNCTION %s SECURITY DEFINER SET search_path = public', r.sig);
    END LOOP;
END $$;

-- EXECUTE de funciones y procedimientos: por defecto PostgreSQL lo concede a PUBLIC;
-- se revoca (ya con todas las funciones creadas) y se concede solo a quien corresponde.
REVOKE ALL ON ALL FUNCTIONS  IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL PROCEDURES IN SCHEMA public FROM PUBLIC;
GRANT EXECUTE ON FUNCTION usuario_actual(), hora_en_rango(TIME, TIME, TIME),
      parada_disponible_transbordo(VARCHAR), incidencia_vigente(INTEGER)
      TO rol_admin, rol_funcionario, rol_guia, rol_comercio, rol_visitante;
GRANT EXECUTE ON FUNCTION autenticar_usuario(VARCHAR, TEXT), registrar_visitante(VARCHAR, VARCHAR, TEXT,
      VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO app_backend;
GRANT EXECUTE ON FUNCTION hash_clave(TEXT), vencer_credenciales() TO rol_admin;
GRANT EXECUTE ON PROCEDURE eliminar_hito(INTEGER), eliminar_via(INTEGER), eliminar_parada(VARCHAR)
      TO rol_admin, rol_funcionario;
GRANT EXECUTE ON PROCEDURE quitar_item_itinerario(INTEGER, INTEGER)
      TO rol_admin, rol_funcionario, rol_guia, rol_visitante;
GRANT EXECUTE ON PROCEDURE eliminar_ruta(INTEGER)
      TO rol_admin, rol_funcionario, rol_guia, rol_visitante;

-- ---------------------------------------------------------------------
-- 4. PRIVILEGIOS SOBRE OBJETOS
-- ---------------------------------------------------------------------

-- rol_admin: todo sobre las tablas (soporte tecnico y gestion de cuentas)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO rol_admin;

-- Lectura de consulta para todos los roles de negocio (catalogo, rutas, servicios, evaluaciones...)
GRANT SELECT ON estado, municipio, parroquia, ubicacion, categoria, hito, clasifica_hito,
    actividad_cultural, recurso_tridimensional, pto_anclaje, modalidad_desplazamiento, via,
    admite_via, parada_transporte, parada_cerca_hito, ruta, ruta_fija, ruta_dinamica,
    prefiere_modalidad, clasifica_ruta, item_itinerario, tramo_ruta, servicio, servicio_ruta,
    experiencia, experiencia_hito, experiencia_servicio, incidencia, incidencia_hito,
    incidencia_via, evaluacion_exp, guia, guia_idioma, guia_especialidad, institucion,
    v_incidencias_activas, v_parada_transbordo
    TO rol_funcionario, rol_guia, rol_comercio, rol_visitante;
-- Comercio: sin la cuenta bancaria ni el numero de permiso (datos sensibles)
GRANT SELECT (id_usuario, rif, razon_social, cat_comercial, aforo, hora_apertura, hora_cierre)
    ON comercio TO rol_funcionario, rol_guia, rol_comercio, rol_visitante;

-- rol_funcionario (institucion): administra territorio, hitos, vias, paradas, rutas fijas e incidencias
GRANT INSERT, UPDATE, DELETE ON estado, municipio, parroquia, ubicacion, categoria, hito,
    clasifica_hito, actividad_cultural, recurso_tridimensional, pto_anclaje,
    modalidad_desplazamiento, via, admite_via, parada_transporte, parada_cerca_hito,
    ruta, ruta_fija, item_itinerario, tramo_ruta, clasifica_ruta TO rol_funcionario;
GRANT SELECT ON visita_hito, recorrido_realizado, credencial TO rol_funcionario;   -- estadisticas
GRANT INSERT, UPDATE, DELETE ON incidencia, incidencia_hito, incidencia_via TO rol_funcionario;

-- rol_guia: sus rutas fijas y la validacion (canje) de credenciales
GRANT INSERT, UPDATE, DELETE ON ruta, ruta_fija, item_itinerario, tramo_ruta, clasifica_ruta TO rol_guia;
GRANT SELECT ON credencial TO rol_guia;
GRANT UPDATE (fecha_hora_canje, estado_credencial) ON credencial TO rol_guia;
GRANT INSERT ON incidencia, incidencia_hito, incidencia_via TO rol_guia;

-- rol_comercio: sus servicios y experiencias, y la validacion de credenciales
GRANT INSERT, UPDATE, DELETE ON servicio, servicio_ruta, experiencia, experiencia_hito,
    experiencia_servicio TO rol_comercio;
GRANT SELECT ON credencial TO rol_comercio;
GRANT UPDATE (fecha_hora_canje, estado_credencial) ON credencial TO rol_comercio;
GRANT INSERT ON incidencia, incidencia_hito, incidencia_via TO rol_comercio;

-- rol_visitante: sus datos, sus rutas dinamicas, visitas, recorridos, evaluaciones y credenciales
GRANT SELECT ON visitante, necesidad_accesibilidad, visita_hito, recorrido_realizado, credencial TO rol_visitante;
GRANT UPDATE (nombres, apellidos, pais_origen, idioma_nativo, tlf_emergencia, grupo_sanguineo)
    ON visitante TO rol_visitante;
GRANT INSERT, UPDATE, DELETE ON necesidad_accesibilidad TO rol_visitante;
GRANT INSERT ON visita_hito TO rol_visitante;
GRANT INSERT, UPDATE ON recorrido_realizado TO rol_visitante;
GRANT INSERT, UPDATE, DELETE ON evaluacion_exp TO rol_visitante;
GRANT INSERT ON credencial TO rol_visitante;
GRANT UPDATE (estado_credencial) ON credencial TO rol_visitante;                  -- cancelar la propia
GRANT INSERT, UPDATE, DELETE ON ruta, ruta_dinamica, prefiere_modalidad, clasifica_ruta,
    item_itinerario, tramo_ruta TO rol_visitante;
GRANT INSERT ON incidencia, incidencia_hito, incidencia_via TO rol_visitante;

-- usuario: sin acceso directo para los roles de negocio (clave_hash). Solo admin.

-- ---------------------------------------------------------------------
-- 5. SEGURIDAD POR FILAS (RLS)
-- ---------------------------------------------------------------------
ALTER TABLE credencial             ENABLE ROW LEVEL SECURITY;
ALTER TABLE visita_hito            ENABLE ROW LEVEL SECURITY;
ALTER TABLE recorrido_realizado    ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitante              ENABLE ROW LEVEL SECURITY;
ALTER TABLE necesidad_accesibilidad ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluacion_exp         ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicio               ENABLE ROW LEVEL SECURITY;
ALTER TABLE servicio_ruta          ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiencia            ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiencia_hito       ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiencia_servicio   ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruta                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruta_fija              ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruta_dinamica          ENABLE ROW LEVEL SECURITY;
ALTER TABLE prefiere_modalidad     ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_itinerario        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tramo_ruta             ENABLE ROW LEVEL SECURITY;
ALTER TABLE clasifica_ruta         ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidencia             ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidencia_hito        ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidencia_via         ENABLE ROW LEVEL SECURITY;

-- Admin: acceso total a todas las tablas con RLS.
-- Consulta abierta (SELECT) para los roles de negocio en las tablas publicas.
DO $$
DECLARE t TEXT;
BEGIN
    FOR t IN SELECT c.relname FROM pg_class c
              WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND c.relrowsecurity LOOP
        EXECUTE format('CREATE POLICY admin_todo ON %I FOR ALL TO rol_admin USING (TRUE) WITH CHECK (TRUE)', t);
    END LOOP;
    FOREACH t IN ARRAY ARRAY['evaluacion_exp','servicio','servicio_ruta','experiencia','experiencia_hito',
        'experiencia_servicio','ruta','ruta_fija','ruta_dinamica','prefiere_modalidad','item_itinerario',
        'tramo_ruta','clasifica_ruta','incidencia','incidencia_hito','incidencia_via'] LOOP
        EXECUTE format('CREATE POLICY consulta_abierta ON %I FOR SELECT TO rol_funcionario, rol_guia, rol_comercio, rol_visitante USING (TRUE)', t);
    END LOOP;
END $$;

-- Visitante: solo sus propios datos privados
CREATE POLICY visitante_propio ON visitante FOR ALL TO rol_visitante
    USING (id_usuario = usuario_actual()) WITH CHECK (id_usuario = usuario_actual());
CREATE POLICY necesidad_propia ON necesidad_accesibilidad FOR ALL TO rol_visitante
    USING (id_usuario = usuario_actual()) WITH CHECK (id_usuario = usuario_actual());
CREATE POLICY visita_propia ON visita_hito FOR ALL TO rol_visitante
    USING (id_visitante = usuario_actual()) WITH CHECK (id_visitante = usuario_actual());
CREATE POLICY recorrido_propio ON recorrido_realizado FOR ALL TO rol_visitante
    USING (id_visitante = usuario_actual()) WITH CHECK (id_visitante = usuario_actual());
CREATE POLICY credencial_propia ON credencial FOR ALL TO rol_visitante
    USING (id_visitante = usuario_actual()) WITH CHECK (id_visitante = usuario_actual());
CREATE POLICY evaluacion_propia ON evaluacion_exp FOR ALL TO rol_visitante
    USING (id_visitante = usuario_actual()) WITH CHECK (id_visitante = usuario_actual());

-- Funcionario: estadisticas de visitas, recorridos y credenciales (solo lectura)
CREATE POLICY visita_funcionario ON visita_hito FOR SELECT TO rol_funcionario USING (TRUE);
CREATE POLICY recorrido_funcionario ON recorrido_realizado FOR SELECT TO rol_funcionario USING (TRUE);
CREATE POLICY credencial_funcionario ON credencial FOR SELECT TO rol_funcionario USING (TRUE);

-- Comercio y guia: solo las credenciales que ellos validan
CREATE POLICY credencial_validador_sel ON credencial FOR SELECT TO rol_comercio, rol_guia
    USING (id_validador = usuario_actual());
CREATE POLICY credencial_validador_upd ON credencial FOR UPDATE TO rol_comercio, rol_guia
    USING (id_validador = usuario_actual()) WITH CHECK (id_validador = usuario_actual());

-- Comercio: sus servicios y experiencias
CREATE POLICY servicio_propio ON servicio FOR ALL TO rol_comercio
    USING (id_comercio = usuario_actual()) WITH CHECK (id_comercio = usuario_actual());
CREATE POLICY servicio_ruta_propio ON servicio_ruta FOR ALL TO rol_comercio
    USING (EXISTS (SELECT 1 FROM servicio s WHERE s.id_servicio = servicio_ruta.id_servicio AND s.id_comercio = usuario_actual()))
    WITH CHECK (EXISTS (SELECT 1 FROM servicio s WHERE s.id_servicio = servicio_ruta.id_servicio AND s.id_comercio = usuario_actual()));
CREATE POLICY experiencia_propia ON experiencia FOR ALL TO rol_comercio
    USING (id_comercio = usuario_actual()) WITH CHECK (id_comercio = usuario_actual());
CREATE POLICY experiencia_hito_propia ON experiencia_hito FOR ALL TO rol_comercio
    USING (EXISTS (SELECT 1 FROM experiencia e WHERE e.id_experiencia = experiencia_hito.id_experiencia AND e.id_comercio = usuario_actual()))
    WITH CHECK (EXISTS (SELECT 1 FROM experiencia e WHERE e.id_experiencia = experiencia_hito.id_experiencia AND e.id_comercio = usuario_actual()));
CREATE POLICY experiencia_servicio_propia ON experiencia_servicio FOR ALL TO rol_comercio
    USING (EXISTS (SELECT 1 FROM experiencia e WHERE e.id_experiencia = experiencia_servicio.id_experiencia AND e.id_comercio = usuario_actual()))
    WITH CHECK (EXISTS (SELECT 1 FROM experiencia e WHERE e.id_experiencia = experiencia_servicio.id_experiencia AND e.id_comercio = usuario_actual()));

-- Rutas: el funcionario gestiona todas; el guia sus rutas fijas; el visitante sus rutas dinamicas
CREATE POLICY ruta_funcionario ON ruta FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY ruta_fija_funcionario ON ruta_fija FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY item_funcionario ON item_itinerario FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY tramo_funcionario ON tramo_ruta FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY clasifica_ruta_funcionario ON clasifica_ruta FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY ruta_crear ON ruta FOR INSERT TO rol_guia, rol_visitante WITH CHECK (TRUE);
CREATE POLICY ruta_mod_guia ON ruta FOR UPDATE TO rol_guia
    USING (EXISTS (SELECT 1 FROM ruta_fija f WHERE f.id_ruta = ruta.id_ruta AND f.id_guia = usuario_actual()))
    WITH CHECK (EXISTS (SELECT 1 FROM ruta_fija f WHERE f.id_ruta = ruta.id_ruta AND f.id_guia = usuario_actual()));
CREATE POLICY ruta_del_guia ON ruta FOR DELETE TO rol_guia
    USING (EXISTS (SELECT 1 FROM ruta_fija f WHERE f.id_ruta = ruta.id_ruta AND f.id_guia = usuario_actual()));
CREATE POLICY ruta_mod_visitante ON ruta FOR UPDATE TO rol_visitante
    USING (EXISTS (SELECT 1 FROM ruta_dinamica d WHERE d.id_ruta = ruta.id_ruta AND d.id_visitante = usuario_actual()))
    WITH CHECK (EXISTS (SELECT 1 FROM ruta_dinamica d WHERE d.id_ruta = ruta.id_ruta AND d.id_visitante = usuario_actual()));
CREATE POLICY ruta_del_visitante ON ruta FOR DELETE TO rol_visitante
    USING (EXISTS (SELECT 1 FROM ruta_dinamica d WHERE d.id_ruta = ruta.id_ruta AND d.id_visitante = usuario_actual()));

CREATE POLICY ruta_fija_propia ON ruta_fija FOR ALL TO rol_guia
    USING (id_guia = usuario_actual()) WITH CHECK (id_guia = usuario_actual());
CREATE POLICY ruta_dinamica_propia ON ruta_dinamica FOR ALL TO rol_visitante
    USING (id_visitante = usuario_actual()) WITH CHECK (id_visitante = usuario_actual());

DO $$
DECLARE t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['item_itinerario','tramo_ruta','clasifica_ruta','prefiere_modalidad'] LOOP
        IF t <> 'prefiere_modalidad' THEN
            EXECUTE format($f$CREATE POLICY %I ON %I FOR ALL TO rol_guia
                USING (EXISTS (SELECT 1 FROM ruta_fija f WHERE f.id_ruta = %I.id_ruta AND f.id_guia = usuario_actual()))
                WITH CHECK (EXISTS (SELECT 1 FROM ruta_fija f WHERE f.id_ruta = %I.id_ruta AND f.id_guia = usuario_actual()))$f$,
                t || '_guia', t, t, t);
        END IF;
        EXECUTE format($f$CREATE POLICY %I ON %I FOR ALL TO rol_visitante
            USING (EXISTS (SELECT 1 FROM ruta_dinamica d WHERE d.id_ruta = %I.id_ruta AND d.id_visitante = usuario_actual()))
            WITH CHECK (EXISTS (SELECT 1 FROM ruta_dinamica d WHERE d.id_ruta = %I.id_ruta AND d.id_visitante = usuario_actual()))$f$,
            t || '_visitante', t, t, t);
    END LOOP;
END $$;

-- Incidencias: cualquier usuario reporta las suyas; el funcionario verifica, ajusta y cierra
CREATE POLICY incidencia_funcionario ON incidencia FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY incidencia_hito_funcionario ON incidencia_hito FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY incidencia_via_funcionario ON incidencia_via FOR ALL TO rol_funcionario USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY incidencia_reportar ON incidencia FOR INSERT TO rol_guia, rol_comercio, rol_visitante
    WITH CHECK (id_usuario_genera = usuario_actual());
CREATE POLICY incidencia_hito_reportar ON incidencia_hito FOR INSERT TO rol_guia, rol_comercio, rol_visitante
    WITH CHECK (EXISTS (SELECT 1 FROM incidencia i WHERE i.num_reporte = incidencia_hito.num_reporte
                           AND i.id_usuario_genera = usuario_actual()));
CREATE POLICY incidencia_via_reportar ON incidencia_via FOR INSERT TO rol_guia, rol_comercio, rol_visitante
    WITH CHECK (EXISTS (SELECT 1 FROM incidencia i WHERE i.num_reporte = incidencia_via.num_reporte
                           AND i.id_usuario_genera = usuario_actual()));
