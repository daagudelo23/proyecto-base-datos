-- =====================================================================
-- RutasVenezuela - Script 08: datos de prueba - usuarios y perfiles
-- Todos los datos de personas son FICTICIOS (cedulas, RIF, correos, cuentas, telefonos).
-- Los correos usan el dominio reservado ejemplo.com.
-- Contrasena de TODAS las cuentas de demostracion de la aplicacion: Demo1234
--   (se guarda con hash bcrypt, nunca en texto plano).
-- Ids: 1-6 instituciones | 7-18 guias | 19-28 comercios | 29-88 visitantes.
-- Autoria: Salome Alburjas (visitantes y comercios); Daniel Agudelo (guias e instituciones).
-- =====================================================================
BEGIN;

CREATE TEMP TABLE t_clave ON COMMIT DROP AS SELECT hash_clave('Demo1234') AS h;

-- ---------------------------------------------------------------------
-- Instituciones (1-6)
-- ---------------------------------------------------------------------
INSERT INTO usuario (id_usuario, identificador_acceso, correo, clave_hash, fecha_registro) VALUES
 (1,'J-30011111-1','enlace.dc@patrimonio.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:00'),
 (2,'J-30022222-2','enlace.merida@turismo.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:10'),
 (3,'J-30033333-3','enlace.falcon@parques.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:20'),
 (4,'J-30044444-4','enlace.carabobo@cultura.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:30'),
 (5,'J-30055555-5','enlace.monagas@turismo.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:40'),
 (6,'J-30066666-6','enlace.zulia@turismo.ejemplo.com',(SELECT h FROM t_clave),'2026-09-01 08:50');
INSERT INTO institucion (id_usuario, rif_inst, denominacion, nivel_territorial, funcionario, decreto) VALUES
 (1,'J-30011111-1','Instituto Regional de Patrimonio Cultural del Distrito Capital','estadal','Marisol Contreras','Decreto N° 1.205 de 2012'),
 (2,'J-30022222-2','Corporación de Turismo del Estado Mérida','estadal','Hernán Villegas','Decreto N° 0.874 de 2010'),
 (3,'J-30033333-3','Fundación Parques y Costas de Falcón','estadal','Yolanda Bracho','Decreto N° 2.310 de 2014'),
 (4,'J-30044444-4','Dirección de Cultura y Patrimonio de Carabobo','estadal','Rubén Aponte','Decreto N° 1.512 de 2011'),
 (5,'J-30055555-5','Instituto de Turismo del Estado Monagas','estadal','Clarisa Marcano','Decreto N° 0.931 de 2009'),
 (6,'J-30066666-6','Corporación Turística del Zulia','estadal','Ismael Fuenmayor','Decreto N° 1.777 de 2013');

-- ---------------------------------------------------------------------
-- Guias (7-18): RTN + licencia
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_guia (id INTEGER, rtn TEXT, lic TEXT, acred TEXT, anios INTEGER, tarifa NUMERIC,
                          zona TEXT, idiomas TEXT, especialidades TEXT) ON COMMIT DROP;
INSERT INTO t_guia VALUES
 (7,'RTN-2019-0107','LIC-VE-0107','Guía de Turismo Patrimonial',12,8.50,'Distrito Capital','español;inglés','historia colonial;patrimonio'),
 (8,'RTN-2018-0208','LIC-VE-0208','Guía de Turismo Cultural',9,7.00,'Distrito Capital','español;inglés;francés','arte y museos;arquitectura'),
 (9,'RTN-2020-0309','LIC-VE-0309','Guía de Montaña Nivel II',7,9.00,'Distrito Capital','español;inglés','senderismo;flora y fauna'),
 (10,'RTN-2017-0410','LIC-VE-0410','Guía de Turismo de Aventura',15,10.00,'Mérida','español;inglés;alemán','alta montaña;teleférico'),
 (11,'RTN-2021-0511','LIC-VE-0511','Baquiano Andino Certificado',5,6.50,'Mérida','español','páramo;comunidades andinas'),
 (12,'RTN-2016-0612','LIC-VE-0612','Guía de Turismo Patrimonial',18,8.00,'Falcón','español;inglés;holandés','patrimonio colonial;dunas'),
 (13,'RTN-2019-0713','LIC-VE-0713','Guía Náutico y de Parques Nacionales',10,9.50,'Falcón','español;inglés','ecoturismo marino;cayos'),
 (14,'RTN-2018-0814','LIC-VE-0814','Guía de Turismo Histórico',11,8.00,'Nueva Esparta','español;inglés;italiano','fortificaciones;turismo religioso'),
 (15,'RTN-2022-0915','LIC-VE-0915','Guía de Turismo Urbano',4,6.00,'Carabobo','español;inglés','historia independentista;arquitectura'),
 (16,'RTN-2017-1016','LIC-VE-1016','Guía de Turismo Cultural',13,7.50,'Zulia','español;inglés;portugués','tradiciones zulianas;gastronomía'),
 (17,'RTN-2020-1117','LIC-VE-1117','Guía de Espeleología',8,9.00,'Monagas','español;inglés','cuevas;naturaleza'),
 (18,'RTN-2019-1218','LIC-VE-1218','Guía de Turismo Costero',9,8.50,'Sucre','español;inglés;francés','costas;historia colonial');
INSERT INTO usuario (id_usuario, identificador_acceso, correo, clave_hash, fecha_registro)
SELECT id, rtn || '/' || lic, 'guia' || id || '@guias.ejemplo.com', (SELECT h FROM t_clave),
       TIMESTAMP '2026-09-02 09:00' + id * INTERVAL '3 hours' FROM t_guia;
INSERT INTO guia (id_usuario, nrtn, licencia, acreditacion, anios_trayectoria, tarifa_hora, zona)
SELECT id, rtn, lic, acred, anios, tarifa, zona FROM t_guia;
INSERT INTO guia_idioma (id_usuario, idioma)
SELECT g.id, x.i FROM t_guia g CROSS JOIN LATERAL unnest(string_to_array(g.idiomas, ';')) AS x(i);
INSERT INTO guia_especialidad (id_usuario, especialidad)
SELECT g.id, x.e FROM t_guia g CROSS JOIN LATERAL unnest(string_to_array(g.especialidades, ';')) AS x(e);

-- ---------------------------------------------------------------------
-- Comercios aliados (19-28)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_comercio (id INTEGER, rif TEXT, razon TEXT, cat TEXT, aforo INTEGER,
                              permiso TEXT, ap TIME, ci TIME) ON COMMIT DROP;
INSERT INTO t_comercio VALUES
 (19,'J-31000019-0','Café del Casco C.A.','gastronomía',40,'PS-DC-0019','08:00','18:00'),
 (20,'J-31000020-1','Arepera Los Andes C.A.','gastronomía',60,'PS-ME-0020','08:00','18:00'),
 (21,'J-31000021-2','Posada Mucubají C.A.','hospedaje',30,'PS-ME-0021','07:00','22:00'),
 (22,'J-31000022-3','Bicicletas y Aventura Ávila C.A.','alquiler de equipos',25,'PS-DC-0022','08:00','18:00'),
 (23,'J-31000023-4','Artesanías de Coro C.A.','artesanía',35,'PS-FA-0023','08:00','18:00'),
 (24,'J-31000024-5','Lanchas Morrocoy C.A.','transporte turístico',50,'PS-FA-0024','07:00','17:00'),
 (25,'J-31000025-6','Restaurante Mar y Sol Pampatar C.A.','gastronomía',80,'PS-NE-0025','08:00','18:00'),
 (26,'J-31000026-7','Dulces y Panes de Valencia C.A.','gastronomía',45,'PS-CA-0026','08:00','18:00'),
 (27,'J-31000027-8','Cocina Zuliana La Chinita C.A.','gastronomía',70,'PS-ZU-0027','08:00','18:00'),
 (28,'J-31000028-9','Hostal y Excursiones Mochima C.A.','hospedaje',28,'PS-SU-0028','08:00','18:00');
INSERT INTO usuario (id_usuario, identificador_acceso, correo, clave_hash, fecha_registro)
SELECT id, rif, 'contacto' || id || '@comercios.ejemplo.com', (SELECT h FROM t_clave),
       TIMESTAMP '2026-09-05 10:00' + id * INTERVAL '5 hours' FROM t_comercio;
INSERT INTO comercio (id_usuario, rif, razon_social, cat_comercial, aforo, num_permiso, hora_apertura, hora_cierre, cta_bancaria)
SELECT id, rif, razon, cat, aforo, permiso, ap, ci, '0102-' || lpad((id * 7919)::text, 4, '0') || '-' || lpad((id * 104729)::text, 10, '0')
  FROM t_comercio;

-- ---------------------------------------------------------------------
-- Visitantes (29-88): 60 personas ficticias, 10 extranjeras
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_vis ON COMMIT DROP AS
WITH g AS (
    SELECT i,
           (ARRAY['Andrea','Carlos','María','José','Luisa','Pedro','Gabriela','Miguel','Valentina','Luis',
                  'Daniela','Jorge','Camila','Rafael','Sofía','Daniel','Isabella','Alejandro','Mariana','Eduardo'])[1 + (i * 7) % 20] AS nombre,
           (ARRAY['Rodríguez','González','Pérez','Fernández','Ramírez','Torres','Medina','Mendoza','Castillo','Rojas',
                  'Herrera','Silva','Márquez','Navarro','Pacheco','Salazar','Quintero','Ortega','Blanco','Paredes'])[1 + (i * 3 + i / 20) % 20] AS apellido,
           CASE WHEN i % 6 = 0
                THEN (ARRAY['Colombia','España','Argentina','Chile','Brasil','Estados Unidos','Italia','Portugal','Francia','México'])[1 + (i / 6 - 1) % 10]
                ELSE 'Venezuela' END AS pais
      FROM generate_series(1, 60) AS i
)
SELECT 28 + i AS id, i, nombre, apellido, pais,
       CASE WHEN pais = 'Venezuela' THEN 'cedula' ELSE 'pasaporte' END AS tipo_doc,
       CASE WHEN pais = 'Venezuela' THEN 'V-' || (12000000 + i * 173461) ELSE 'P-' || (40000000 + i * 7919) END AS ident,
       lower(translate(nombre, 'áéíóúñ', 'aeioun')) || '.' || lower(translate(apellido, 'áéíóúñ', 'aeioun')) || i || '@ejemplo.com' AS correo,
       CASE WHEN pais IN ('Brasil','Portugal') THEN 'portugués' WHEN pais = 'Estados Unidos' THEN 'inglés'
            WHEN pais = 'Italia' THEN 'italiano' WHEN pais = 'Francia' THEN 'francés' ELSE 'español' END AS idioma,
       '+58 ' || (ARRAY['412','414','416','424','426'])[1 + i % 5] || '-' || lpad(((i * 7919) % 10000000)::text, 7, '0') AS tlf,
       (ARRAY['O+','A+','B+','AB+','O-','A-','B-','AB-'])[1 + i % 8] AS sangre
  FROM g;
INSERT INTO usuario (id_usuario, identificador_acceso, correo, clave_hash, estado_cuenta, fecha_registro)
SELECT id, ident, correo, (SELECT h FROM t_clave),
       CASE WHEN i IN (17, 44) THEN 'suspendida' ELSE 'activa' END,
       TIMESTAMP '2026-09-10 08:00' + ((i * 17) % 80) * INTERVAL '1 day' + (i % 12) * INTERVAL '1 hour'
  FROM t_vis;
INSERT INTO visitante (id_usuario, tipo_documento, nombres, apellidos, pais_origen, idioma_nativo, tlf_emergencia, grupo_sanguineo)
SELECT id, tipo_doc, nombre, apellido, pais, idioma, tlf, sangre FROM t_vis;

-- Necesidades de accesibilidad de algunos visitantes
INSERT INTO necesidad_accesibilidad (id_usuario, tipo, descripcion)
SELECT 28 + i,
       CASE WHEN i % 2 = 0 THEN 'física' ELSE 'sensorial' END,
       CASE WHEN i % 2 = 0 THEN (ARRAY['Usa silla de ruedas','Movilidad reducida: no puede subir escaleras','Usa muletas'])[1 + (i / 2) % 3]
            ELSE (ARRAY['Baja visión','Hipoacusia','Requiere señalización en braille'])[1 + (i / 2) % 3] END
  FROM generate_series(3, 60, 6) AS i;

COMMIT;
