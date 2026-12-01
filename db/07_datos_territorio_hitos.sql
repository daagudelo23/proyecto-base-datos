-- =====================================================================
-- RutasVenezuela - Script 07: datos de prueba - territorio, categorias e hitos
-- Ejecutar despues de 01 a 06. Cada script de datos es una transaccion (BEGIN ... COMMIT)
-- porque las reglas "al menos uno" (estado con municipio, hito con categoria) se validan al COMMIT.
--
-- NOTA: los lugares son reales; las coordenadas, elevaciones, horarios y estados operativos son
-- APROXIMADOS o FICTICIOS y se usan solo con fines de demostracion. Los nombres marcados
-- "(demo)" son inventados.
-- Autoria: datos territoriales: Salome Alburjas; hitos: Daniel Agudelo (ajustar a la realidad).
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- Estados (24 entidades federales)
-- ---------------------------------------------------------------------
INSERT INTO estado (id_estado, nombre_estado) VALUES
 (1,'Amazonas'),(2,'Anzoátegui'),(3,'Apure'),(4,'Aragua'),(5,'Barinas'),(6,'Bolívar'),
 (7,'Carabobo'),(8,'Cojedes'),(9,'Delta Amacuro'),(10,'Distrito Capital'),(11,'Falcón'),
 (12,'Guárico'),(13,'La Guaira'),(14,'Lara'),(15,'Mérida'),(16,'Miranda'),(17,'Monagas'),
 (18,'Nueva Esparta'),(19,'Portuguesa'),(20,'Sucre'),(21,'Táchira'),(22,'Trujillo'),
 (23,'Yaracuy'),(24,'Zulia');

-- ---------------------------------------------------------------------
-- Municipios y parroquias (se repiten nombres: varios Sucre, Libertador, San Jose)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_parroquia (estado TEXT, municipio TEXT, parroquia TEXT) ON COMMIT DROP;
INSERT INTO t_parroquia VALUES
 ('Amazonas','Atures','Fernando Girón Tovar'),('Amazonas','Atures','Luis Alberto Gómez'),
 ('Amazonas','Atures','Parhueña'),('Amazonas','Atures','Platanillal'),('Amazonas','Alto Orinoco','La Esmeralda'),
 ('Anzoátegui','Simón Bolívar','El Carmen'),('Anzoátegui','Simón Bolívar','San Cristóbal'),
 ('Anzoátegui','Simón Bolívar','Bergantín'),('Anzoátegui','Sotillo','Puerto La Cruz'),
 ('Anzoátegui','Sotillo','Pozuelos'),('Anzoátegui','Guanta','Guanta'),('Anzoátegui','Guanta','Chorrerón'),
 ('Apure','San Fernando','San Fernando'),('Apure','San Fernando','El Recreo'),
 ('Apure','San Fernando','Peñalver'),('Apure','Biruaca','Biruaca'),
 ('Aragua','Girardot','Madre María de San José'),('Aragua','Girardot','Choroní'),
 ('Aragua','Girardot','Joaquín Crespo'),('Aragua','Libertador','Palo Negro'),
 ('Aragua','Libertador','San Martín de Porres'),('Aragua','Mariño','Turmero'),
 ('Aragua','Mariño','Samán de Güere'),('Aragua','Costa de Oro','Ocumare de la Costa'),
 ('Barinas','Barinas','Barinas'),('Barinas','Barinas','Alfredo Arvelo Larriva'),
 ('Barinas','Barinas','Corazón de Jesús'),('Barinas','Sucre','Sabaneta'),
 ('Barinas','Sucre','Rodríguez Domínguez'),('Barinas','Bolívar','Barinitas'),
 ('Bolívar','Caroní','Cachamay'),('Bolívar','Caroní','Unare'),('Bolívar','Caroní','Universidad'),
 ('Bolívar','Gran Sabana','Santa Elena de Uairén'),('Bolívar','Gran Sabana','Ikabarú'),
 ('Bolívar','Gran Sabana','Canaima'),('Bolívar','Heres','Catedral'),('Bolívar','Heres','Agua Salada'),
 ('Bolívar','Heres','Vista Hermosa'),
 ('Carabobo','Valencia','Catedral'),('Carabobo','Valencia','Candelaria'),('Carabobo','Valencia','San José'),
 ('Carabobo','Valencia','Santa Rosa'),('Carabobo','Valencia','Miguel Peña'),
 ('Carabobo','Puerto Cabello','Goaigoaza'),('Carabobo','Puerto Cabello','Fraternidad'),
 ('Carabobo','Puerto Cabello','Juan José Flores'),('Carabobo','Libertador','Tocuyito'),
 ('Carabobo','Libertador','Independencia'),('Carabobo','Bejuma','Bejuma'),
 ('Cojedes','San Carlos','San Carlos de Austria'),('Cojedes','San Carlos','Juan Ángel Bravo'),
 ('Cojedes','Tinaquillo','Tinaquillo'),
 ('Delta Amacuro','Tucupita','San José'),('Delta Amacuro','Tucupita','Leonardo Ruiz Pineda'),
 ('Delta Amacuro','Tucupita','Mariscal Antonio José de Sucre'),
 ('Distrito Capital','Libertador','Catedral'),('Distrito Capital','Libertador','Altagracia'),
 ('Distrito Capital','Libertador','Candelaria'),('Distrito Capital','Libertador','San José'),
 ('Distrito Capital','Libertador','San Agustín'),('Distrito Capital','Libertador','San Bernardino'),
 ('Distrito Capital','Libertador','El Recreo'),('Distrito Capital','Libertador','La Pastora'),
 ('Distrito Capital','Libertador','El Paraíso'),('Distrito Capital','Libertador','23 de Enero'),
 ('Distrito Capital','Libertador','Santa Teresa'),('Distrito Capital','Libertador','San Pedro'),
 ('Falcón','Miranda','Santa Ana'),('Falcón','Miranda','San Antonio'),('Falcón','Miranda','Guzmán Guillermo'),
 ('Falcón','Carirubana','Norte'),('Falcón','Carirubana','Punta Cardón'),('Falcón','Carirubana','Carirubana'),
 ('Falcón','Sucre','La Vela'),('Falcón','Silva','Tucacas'),
 ('Guárico','Juan Germán Roscio','San Juan de los Morros'),('Guárico','Juan Germán Roscio','Parapara'),
 ('Guárico','Leonardo Infante','Valle de la Pascua'),
 ('La Guaira','Vargas','La Guaira'),('La Guaira','Vargas','Macuto'),('La Guaira','Vargas','Naiguatá'),
 ('La Guaira','Vargas','Catia La Mar'),('La Guaira','Vargas','Maiquetía'),
 ('Lara','Iribarren','Concepción'),('Lara','Iribarren','Catedral'),('Lara','Iribarren','Santa Rosa'),
 ('Lara','Iribarren','Unión'),('Lara','Palavecino','Cabudare'),('Lara','Andrés Eloy Blanco','Sanare'),
 ('Mérida','Libertador','Milla'),('Mérida','Libertador','Sagrario'),('Mérida','Libertador','Arias'),
 ('Mérida','Libertador','El Llano'),('Mérida','Campo Elías','Jají'),('Mérida','Rangel','Apartaderos'),
 ('Mérida','Rangel','Mucuchíes'),('Mérida','Santos Marquina','Tabay'),('Mérida','Sucre','Lagunillas'),
 ('Miranda','Sucre','Petare'),('Miranda','Sucre','Leoncio Martínez'),('Miranda','Sucre','Caucagüita'),
 ('Miranda','Baruta','Baruta'),('Miranda','Baruta','El Cafetal'),('Miranda','Chacao','Chacao'),
 ('Miranda','El Hatillo','Santa Rosalía de Palermo'),('Miranda','Guaicaipuro','Los Teques'),
 ('Miranda','Libertador','Tácata'),
 ('Monagas','Maturín','San Simón'),('Monagas','Maturín','Boquerón'),('Monagas','Caripe','Caripe'),
 ('Monagas','Libertador','Temblador'),
 ('Nueva Esparta','Arismendi','La Asunción'),('Nueva Esparta','Mariño','Porlamar'),
 ('Nueva Esparta','García','El Valle del Espíritu Santo'),('Nueva Esparta','Maneiro','Pampatar'),
 ('Nueva Esparta','Antolín del Campo','Antolín del Campo'),
 ('Portuguesa','Guanare','Guanare'),('Portuguesa','Guanare','Córdoba'),('Portuguesa','Páez','Payara'),
 ('Sucre','Sucre','Santa Inés'),('Sucre','Sucre','Altagracia'),('Sucre','Sucre','Ayacucho'),
 ('Sucre','Bermúdez','Santa Catalina'),('Sucre','Mochima','Mochima'),('Sucre','Arismendi','Río Caribe'),
 ('Sucre','Libertador','Tunapuy'),
 ('Táchira','San Cristóbal','San Juan Bautista'),('Táchira','San Cristóbal','Pedro María Morantes'),
 ('Táchira','Cárdenas','Táriba'),('Táchira','Libertador','Abejales'),
 ('Táchira','Bolívar','San Antonio del Táchira'),
 ('Trujillo','Trujillo','Matriz'),('Trujillo','Trujillo','Chiquinquirá'),
 ('Trujillo','Valera','Juan Ignacio Montilla'),('Trujillo','Boconó','Boconó'),
 ('Trujillo','Sucre','Sabana de Mendoza'),
 ('Yaracuy','San Felipe','San Felipe'),('Yaracuy','San Felipe','Albarico'),('Yaracuy','Bruzual','Chivacoa'),
 ('Yaracuy','Nirgua','Nirgua'),
 ('Zulia','Maracaibo','Chiquinquirá'),('Zulia','Maracaibo','Santa Lucía'),
 ('Zulia','Maracaibo','Olegario Villalobos'),('Zulia','Maracaibo','Cacique Mara'),
 ('Zulia','San Francisco','San Francisco'),('Zulia','Páez','Sinamaica'),('Zulia','Mara','San Rafael'),
 ('Zulia','Sucre','Bobures');

INSERT INTO municipio (id_estado, nombre_municipio)
SELECT DISTINCT e.id_estado, p.municipio FROM t_parroquia p JOIN estado e ON e.nombre_estado = p.estado;

INSERT INTO parroquia (id_estado, nombre_municipio, nombre_parroquia)
SELECT e.id_estado, p.municipio, p.parroquia FROM t_parroquia p JOIN estado e ON e.nombre_estado = p.estado;

DO $$ BEGIN
    IF (SELECT count(*) FROM parroquia) <> (SELECT count(*) FROM t_parroquia) THEN
        RAISE EXCEPTION 'Parroquias: no coinciden las filas cargadas con las del script';
    END IF;
END $$;

-- ---------------------------------------------------------------------
-- Categorias
-- ---------------------------------------------------------------------
INSERT INTO categoria (id_cat, nombre) VALUES
 (1,'Histórico'),(2,'Natural'),(3,'Religioso'),(4,'Cultural'),(5,'Gastronómico'),(6,'Aventura'),
 (7,'Playas'),(8,'Arquitectura'),(9,'Museos'),(10,'Recreación'),(11,'Mercados y artesanía');

-- ---------------------------------------------------------------------
-- Hitos (n = id del hito = id de su ubicacion)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_hito (
    n INTEGER, estado TEXT, municipio TEXT, parroquia TEXT, nombre TEXT,
    lat NUMERIC, lon NUMERIC, elev NUMERIC, estado_op TEXT, libre BOOLEAN,
    apertura TIME, cierre TIME, categorias TEXT) ON COMMIT DROP;
INSERT INTO t_hito VALUES
 -- Distrito Capital
 (1,'Distrito Capital','Libertador','Altagracia','Panteón Nacional',10.5106,-66.9143,920,'disponible',false,'09:00','16:00','Histórico;Arquitectura'),
 (2,'Distrito Capital','Libertador','Catedral','Casa Natal de Simón Bolívar',10.5063,-66.9147,915,'en restauración',false,'09:00','16:30','Histórico;Museos'),
 (3,'Distrito Capital','Libertador','Catedral','Plaza Bolívar de Caracas',10.5066,-66.9140,915,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 (4,'Distrito Capital','Libertador','Catedral','Catedral de Caracas',10.5063,-66.9139,915,'disponible',false,'08:00','17:00','Religioso;Arquitectura'),
 (5,'Distrito Capital','Libertador','Catedral','Museo Sacro de la Catedral',10.5063,-66.9139,915,'disponible',false,'09:00','16:00','Museos;Religioso'),
 (6,'Distrito Capital','Libertador','Catedral','Capitolio Nacional',10.5058,-66.9134,914,'disponible',false,'08:30','16:30','Arquitectura;Histórico'),
 (7,'Distrito Capital','Libertador','San Bernardino','Teleférico Waraira Repano (Estación Maripérez)',10.5156,-66.8995,960,'disponible',false,'09:00','17:00','Aventura;Recreación'),
 (8,'Distrito Capital','Libertador','San Bernardino','Quinta de Anauco',10.5183,-66.9009,940,'disponible',false,'09:00','16:30','Museos;Histórico'),
 (9,'Distrito Capital','Libertador','El Recreo','Parque Los Caobos',10.5011,-66.8965,910,'disponible',true,NULL,NULL,'Recreación;Natural'),
 (10,'Distrito Capital','Libertador','El Recreo','Museo de Bellas Artes',10.5007,-66.8970,910,'disponible',false,'09:00','17:00','Museos;Cultural'),
 (11,'Distrito Capital','Libertador','San Agustín','Teatro Teresa Carreño',10.4967,-66.9016,905,'disponible',false,'09:00','17:00','Cultural;Arquitectura'),
 (12,'Distrito Capital','Libertador','23 de Enero','Cuartel de la Montaña',10.5083,-66.9276,935,'disponible',false,'09:00','16:00','Histórico'),
 (13,'Distrito Capital','Libertador','Altagracia','Mercado de Quinta Crespo',10.5100,-66.9230,925,'clausurado temporalmente',false,'06:00','16:00','Mercados y artesanía;Gastronómico'),
 (14,'Distrito Capital','Libertador','La Pastora','Antiguo Cine Rialto (demo)',10.5143,-66.9128,930,'cerrado permanentemente',false,'09:00','16:00','Arquitectura;Cultural'),
 (15,'Distrito Capital','Libertador','Candelaria','Iglesia de La Candelaria',10.5033,-66.9082,912,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (16,'Distrito Capital','Libertador','Catedral','Museo Bolivariano',10.5063,-66.9147,915,'disponible',false,'09:00','16:30','Museos;Histórico'),
 -- Miranda
 (17,'Miranda','Sucre','Leoncio Martínez','Parque del Este',10.4975,-66.8350,900,'disponible',false,'06:00','17:00','Natural;Recreación'),
 (18,'Miranda','Chacao','Chacao','Plaza Altamira',10.4965,-66.8528,925,'disponible',true,NULL,NULL,'Recreación;Arquitectura'),
 (19,'Miranda','Sucre','Petare','Casco Histórico de Petare',10.4778,-66.8085,830,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 (20,'Miranda','Sucre','Leoncio Martínez','Parque Los Chorros',10.5233,-66.8240,980,'disponible',false,'08:00','17:00','Natural;Recreación'),
 (21,'Miranda','Chacao','Chacao','Waraira Repano – Entrada Sabas Nieves',10.5285,-66.8603,1100,'disponible',false,'08:00','17:00','Natural;Aventura'),
 (22,'Miranda','Guaicaipuro','Los Teques','Plaza Guaicaipuro de Los Teques',10.3441,-67.0419,1190,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 -- Aragua
 (23,'Aragua','Girardot','Madre María de San José','Plaza Bolívar de Maracay',10.2469,-67.5958,440,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 (24,'Aragua','Girardot','Choroní','Casco colonial de Choroní',10.4965,-67.6038,20,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 (25,'Aragua','Girardot','Choroní','Playa Grande de Choroní',10.5110,-67.5994,2,'disponible',true,NULL,NULL,'Playas;Natural'),
 (26,'Aragua','Costa de Oro','Ocumare de la Costa','Bahía de Cata',10.4856,-67.7700,3,'disponible',true,NULL,NULL,'Playas;Natural'),
 -- Carabobo
 (27,'Carabobo','Libertador','Tocuyito','Campo de Carabobo',10.1700,-68.0750,520,'disponible',false,'08:00','17:00','Histórico;Museos'),
 (28,'Carabobo','Valencia','Catedral','Catedral de Valencia',10.1620,-68.0077,480,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (29,'Carabobo','Valencia','Catedral','Teatro Municipal de Valencia',10.1630,-68.0090,480,'en restauración',false,'09:00','17:00','Cultural;Arquitectura'),
 (30,'Carabobo','Valencia','Catedral','Plaza Bolívar de Valencia',10.1625,-68.0083,480,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 (31,'Carabobo','Puerto Cabello','Goaigoaza','Castillo San Felipe de Puerto Cabello',10.4755,-68.0150,12,'disponible',false,'09:00','17:00','Histórico;Arquitectura'),
 -- Mérida
 (32,'Mérida','Libertador','Milla','Teleférico de Mérida (Estación Barinitas)',8.5962,-71.1475,1640,'disponible',false,'08:00','16:00','Aventura;Recreación'),
 (33,'Mérida','Libertador','Milla','Mirador de la Estación Barinitas',8.5962,-71.1475,1640,'disponible',true,NULL,NULL,'Recreación;Natural'),
 (34,'Mérida','Libertador','Sagrario','Plaza Bolívar de Mérida',8.5897,-71.1557,1630,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 (35,'Mérida','Libertador','Sagrario','Catedral Basílica de Mérida',8.5894,-71.1559,1630,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (36,'Mérida','Libertador','Milla','Mercado Principal de Mérida',8.5953,-71.1491,1635,'disponible',false,'06:00','17:00','Mercados y artesanía;Gastronómico'),
 (37,'Mérida','Rangel','Apartaderos','Laguna de Mucubají',8.7924,-70.8203,3540,'disponible',true,NULL,NULL,'Natural;Aventura'),
 (38,'Mérida','Campo Elías','Jají','Pueblo de Jají',8.6350,-71.2150,1750,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 -- Lara
 (39,'Lara','Iribarren','Concepción','Catedral de Barquisimeto',10.0646,-69.3235,565,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (40,'Lara','Iribarren','Concepción','Zoológico y Parque Botánico Bararida',10.0700,-69.3350,560,'disponible',false,'09:00','17:00','Natural;Recreación'),
 (41,'Lara','Andrés Eloy Blanco','Sanare','Parque Nacional Yacambú',9.7167,-69.6167,1500,'disponible',false,'08:00','17:00','Natural;Aventura'),
 -- Falcón
 (42,'Falcón','Miranda','Santa Ana','Casco colonial de Coro',11.4045,-69.6735,15,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 (43,'Falcón','Miranda','San Antonio','Médanos de Coro',11.4450,-69.6900,5,'disponible',true,NULL,NULL,'Natural;Aventura'),
 (44,'Falcón','Silva','Tucacas','Parque Nacional Morrocoy – Cayo Sombrero',10.8600,-68.2500,0,'disponible',false,'07:00','17:00','Playas;Natural'),
 -- Nueva Esparta
 (45,'Nueva Esparta','Arismendi','La Asunción','Castillo de Santa Rosa',11.0300,-63.8630,90,'disponible',false,'09:00','17:00','Histórico;Arquitectura'),
 (46,'Nueva Esparta','Maneiro','Pampatar','Castillo San Carlos de Borromeo',10.9980,-63.7970,10,'disponible',false,'09:00','17:00','Histórico;Arquitectura'),
 (47,'Nueva Esparta','García','El Valle del Espíritu Santo','Basílica de Nuestra Señora del Valle',11.0000,-63.8900,25,'disponible',false,'06:00','18:00','Religioso;Arquitectura'),
 (48,'Nueva Esparta','Antolín del Campo','Antolín del Campo','Playa El Agua',11.1500,-63.8450,2,'disponible',true,NULL,NULL,'Playas'),
 -- Zulia
 (49,'Zulia','Maracaibo','Chiquinquirá','Basílica de Nuestra Señora de Chiquinquirá',10.6670,-71.6170,6,'disponible',false,'06:00','18:00','Religioso;Arquitectura'),
 (50,'Zulia','Maracaibo','Santa Lucía','Barrio Santa Lucía',10.6580,-71.6120,6,'disponible',true,NULL,NULL,'Histórico;Cultural'),
 (51,'Zulia','Maracaibo','Chiquinquirá','Parque La Marina',10.6640,-71.6240,5,'disponible',false,'08:00','18:00','Recreación;Natural'),
 (52,'Zulia','Páez','Sinamaica','Laguna de Sinamaica',11.0500,-71.8800,2,'disponible',false,'07:00','18:00','Natural;Aventura'),
 -- Táchira y Trujillo
 (53,'Táchira','San Cristóbal','San Juan Bautista','Catedral de San Cristóbal',7.7690,-72.2253,830,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (54,'Táchira','Cárdenas','Táriba','Basílica de la Virgen de la Consolación de Táriba',7.8190,-72.2200,900,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (55,'Trujillo','Trujillo','Matriz','Catedral de Trujillo',9.3670,-70.4350,790,'disponible',false,'07:00','17:00','Religioso;Arquitectura'),
 (56,'Trujillo','Trujillo','Chiquinquirá','Monumento a la Virgen de la Paz',9.3500,-70.4400,1700,'disponible',false,'08:00','17:00','Religioso;Recreación'),
 -- Oriente
 (57,'Monagas','Caripe','Caripe','Cueva del Guácharo',10.1744,-63.5342,1100,'disponible',false,'08:00','16:00','Natural;Aventura'),
 (58,'Sucre','Mochima','Mochima','Bahía de Mochima',10.3500,-64.3300,3,'disponible',true,NULL,NULL,'Playas;Natural'),
 (59,'Sucre','Sucre','Santa Inés','Castillo de San Antonio de la Eminencia',10.4570,-64.1930,40,'disponible',false,'09:00','17:00','Histórico;Arquitectura'),
 (60,'Anzoátegui','Sotillo','Puerto La Cruz','Paseo Colón',10.2140,-64.6320,5,'disponible',true,NULL,NULL,'Recreación;Playas'),
 -- Guayana, Llanos, Amazonas y otros
 (61,'Bolívar','Gran Sabana','Canaima','Salto Ángel (Parque Nacional Canaima)',5.9701,-62.5362,1000,'disponible',false,'07:00','17:00','Natural;Aventura'),
 (62,'Bolívar','Gran Sabana','Santa Elena de Uairén','Quebrada de Jaspe',4.6120,-61.1120,900,'disponible',false,'08:00','17:00','Natural'),
 (63,'Bolívar','Heres','Catedral','Casco histórico de Ciudad Bolívar',8.1220,-63.5400,50,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 (64,'Bolívar','Caroní','Cachamay','Parque La Llovizna',8.3000,-62.7500,100,'disponible',false,'08:00','17:00','Natural;Recreación'),
 (65,'Portuguesa','Guanare','Guanare','Santuario Nacional de Nuestra Señora de Coromoto',9.0420,-69.7450,180,'disponible',false,'07:00','18:00','Religioso;Arquitectura'),
 (66,'Yaracuy','Bruzual','Chivacoa','Monumento Natural Cerro Sorte',10.1600,-68.8800,450,'disponible',false,'08:00','17:00','Natural;Religioso'),
 (67,'Amazonas','Atures','Fernando Girón Tovar','Parque Tobogán de la Selva',5.6560,-67.5870,85,'disponible',false,'08:00','17:00','Natural;Aventura'),
 (68,'Delta Amacuro','Tucupita','San José','Malecón de Tucupita',9.0600,-62.0500,5,'disponible',true,NULL,NULL,'Recreación;Natural'),
 (69,'La Guaira','Vargas','La Guaira','Casco histórico de La Guaira',10.6020,-66.9330,5,'disponible',true,NULL,NULL,'Histórico;Arquitectura'),
 (70,'La Guaira','Vargas','Naiguatá','Playa Los Caracas',10.6180,-66.7600,2,'disponible',true,NULL,NULL,'Playas'),
 (71,'Guárico','Juan Germán Roscio','San Juan de los Morros','Monumento Natural Los Morros',9.9115,-67.3534,450,'disponible',true,NULL,NULL,'Natural;Aventura'),
 (72,'Barinas','Barinas','Barinas','Catedral de Barinas',8.6226,-70.2075,190,'disponible',false,'07:00','17:00','Religioso;Arquitectura');

DO $$ BEGIN
    IF (SELECT count(*) FROM t_hito t JOIN parroquia p
          ON p.nombre_municipio = t.municipio AND p.nombre_parroquia = t.parroquia
         AND p.id_estado = (SELECT id_estado FROM estado WHERE nombre_estado = t.estado)) <> (SELECT count(*) FROM t_hito) THEN
        RAISE EXCEPTION 'Hitos: alguna parroquia no existe en el territorio cargado';
    END IF;
END $$;

INSERT INTO ubicacion (id_ubicacion, latitud, longitud, elevacion)
SELECT n, lat, lon, elev FROM t_hito;

INSERT INTO hito (id_hito, id_estado, nombre_municipio, nombre_parroquia, nombre, id_ubicacion,
                  estado_operativo, fecha_estado_operativo, libre_acceso, hora_apertura, hora_cierre)
SELECT t.n, e.id_estado, t.municipio, t.parroquia, t.nombre, t.n, t.estado_op,
       CASE WHEN t.estado_op = 'disponible' THEN CURRENT_DATE - 400 ELSE CURRENT_DATE - ((t.n * 13) % 150 + 10) END,
       t.libre, t.apertura, t.cierre
  FROM t_hito t JOIN estado e ON e.nombre_estado = t.estado;

INSERT INTO clasifica_hito (id_hito, id_cat)
SELECT t.n, c.id_cat
  FROM t_hito t
 CROSS JOIN LATERAL unnest(string_to_array(t.categorias, ';')) AS x(nombre_cat)
  JOIN categoria c ON c.nombre = x.nombre_cat;

COMMIT;
