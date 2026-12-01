-- =====================================================================
-- RutasVenezuela - Script 09: datos de prueba - vias, paradas, rutas, servicios y experiencias
-- Los lugares y rutas son reales o verosimiles; coordenadas, tarifas, horarios y estados son
-- aproximados o ficticios (uso exclusivo de demostracion).
-- Ids: rutas 1-12 fijas (guias 7-18) | 13-15 dinamicas (visitantes 29-31).
-- Autoria: vias y paradas: Salome Alburjas; rutas, servicios y experiencias: Daniel Agudelo.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- Modalidades de desplazamiento y vias
-- ---------------------------------------------------------------------
INSERT INTO modalidad_desplazamiento (id_modalidad, nombre) VALUES
 (1,'a pie'),(2,'bicicleta'),(3,'transporte público'),(4,'vehículo adaptado');

CREATE TEMP TABLE t_via (id INTEGER, tipo TEXT, cond TEXT, longitud NUMERIC, estado TEXT, modos TEXT) ON COMMIT DROP;
INSERT INTO t_via VALUES
 (1,'calle','óptima',400,'habilitada','1;2;4'),
 (2,'calle','regular',350,'habilitada','1;2'),
 (3,'avenida','óptima',800,'habilitada','1;2;3;4'),
 (4,'calle','con escalinatas',120,'habilitada','1'),
 (5,'bulevar','óptima',600,'habilitada','1;2;4'),
 (6,'caminería','regular',900,'habilitada','1'),
 (7,'sendero','con desnivel',2200,'habilitada','1'),
 (8,'sendero','deteriorada',3000,'en mantenimiento','1'),
 (9,'calle','cierre total por mantenimiento',300,'cerrada','1'),
 (10,'avenida','óptima',1500,'habilitada','1;2;3;4'),
 (11,'calle','regular',450,'habilitada','1;2'),
 (12,'caminería','con escalinatas',200,'habilitada','1'),
 (13,'avenida','regular',35000,'habilitada','1;3'),
 (14,'sendero','con desnivel',4000,'habilitada','1'),
 (15,'calle','óptima',500,'habilitada','1;2;4'),
 (16,'caminería','regular',1800,'habilitada','1'),
 (17,'calle','cierre total por mantenimiento',600,'cerrada','1'),
 (18,'puente','óptima',250,'habilitada','1;2;4'),
 (19,'sendero','óptima',700,'habilitada','1'),
 (20,'calle','regular',400,'habilitada','1;2'),
 (21,'avenida','óptima',6000,'habilitada','1;2;3;4'),
 (22,'calle','óptima',380,'habilitada','1;2;4'),
 (23,'avenida','regular',900,'habilitada','1;3'),
 (24,'calle','deteriorada',500,'en mantenimiento','1'),
 (25,'avenida','óptima',1200,'habilitada','1;2;3;4'),
 (26,'calle','regular',420,'habilitada','1;2'),
 (27,'sendero','con desnivel',1500,'habilitada','1'),
 (28,'avenida','regular',28000,'habilitada','1;3'),
 (29,'calle','con escalinatas',150,'habilitada','1'),
 (30,'sendero','regular',800,'habilitada','1'),
 (31,'avenida','óptima',700,'habilitada','1;2;3;4');
INSERT INTO via (id_via, tipo_via, condicion, longitud_mts, estado_op)
SELECT id, tipo, cond, longitud, estado FROM t_via;
INSERT INTO admite_via (id_via, id_modalidad)
SELECT v.id, m::INTEGER FROM t_via v CROSS JOIN LATERAL unnest(string_to_array(v.modos, ';')) AS x(m);

-- ---------------------------------------------------------------------
-- Paradas de transporte (cada una con su ubicacion, id 1001+)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_parada (n INTEGER, cod TEXT, nombre TEXT, modalidad TEXT, tarifa NUMERIC, adecuacion TEXT,
    via INTEGER, estado TEXT, municipio TEXT, ap TIME, ci TIME, frec INTEGER, aforo INTEGER,
    techo BOOLEAN, ilum BOOLEAN, taq BOOLEAN, vig BOOLEAN, estac BOOLEAN, estado_op TEXT,
    lat NUMERIC, lon NUMERIC, elev NUMERIC, hitos TEXT) ON COMMIT DROP;
INSERT INTO t_parada VALUES
 (1,'MTR-CCS-CAP','Metro Capitolio','metro',0.50,'total',3,'Distrito Capital','Libertador','05:00','23:00',4,800,true,true,true,true,false,'activa',10.5055,-66.9128,910,'6;3'),
 (2,'MTR-CCS-BEL','Metro Bellas Artes','metro',0.50,'total',3,'Distrito Capital','Libertador','05:00','23:00',4,800,true,true,true,true,false,'activa',10.5007,-66.8985,905,'10;9'),
 (3,'MTR-CCS-PLV','Metro Plaza Venezuela','metro',0.50,'total',3,'Distrito Capital','Libertador','05:00','23:00',4,900,true,true,true,true,false,'activa',10.4955,-66.8924,905,'11'),
 (4,'MTR-CCS-PET','Metro Petare','metro',0.50,'total',31,'Miranda','Sucre','05:00','23:00',5,900,true,true,true,true,true,'activa',10.4790,-66.8050,830,'19'),
 (5,'MTR-CCS-ALT','Metro Altamira','metro',0.50,'total',5,'Miranda','Chacao','05:00','23:00',4,700,true,true,true,true,false,'activa',10.4975,-66.8490,920,'18'),
 (6,'MTC-CCS-SAG','Metrocable San Agustín','teleférico',0.30,'parcial',6,'Distrito Capital','Libertador','06:00','21:00',2,120,true,true,true,true,false,'activa',10.4985,-66.9060,935,'11'),
 (7,'TLF-CCS-MAR','Teleférico Waraira Repano - Maripérez','teleférico',8.00,'parcial',7,'Distrito Capital','Libertador','09:00','17:00',10,200,true,true,true,true,true,'activa',10.5156,-66.8995,960,'7;8'),
 (8,'BUS-CCS-BAN','Terminal La Bandera','autobús',1.00,'parcial',3,'Distrito Capital','Libertador','05:00','22:00',5,400,true,true,true,true,true,'activa',10.4710,-66.9100,890,''),
 (9,'BUS-CCS-CER','Parada Av. Libertador (vía cerrada, demo)','autobús',0.80,'ninguna',9,'Distrito Capital','Libertador','06:00','20:00',10,60,false,false,false,false,false,'activa',10.5020,-66.9110,910,''),
 (10,'TLF-MER-BAR','Teleférico de Mérida - Estación Barinitas','teleférico',25.00,'parcial',10,'Mérida','Libertador','07:00','14:00',15,120,true,true,true,true,false,'activa',8.5962,-71.1475,1640,'32;33'),
 (11,'TLF-MER-MON','Teleférico de Mérida - La Montaña','teleférico',25.00,'ninguna',14,'Mérida','Libertador','07:00','14:00',15,80,true,false,false,true,false,'activa',8.5800,-71.1250,2400,''),
 (12,'TLF-MER-ESP','Teleférico de Mérida - Pico Espejo','teleférico',25.00,'ninguna',14,'Mérida','Libertador','07:00','14:00',15,60,true,false,false,true,false,'activa',8.5400,-71.0600,4765,''),
 (13,'BUS-MER-TER','Terminal de Pasajeros de Mérida','autobús',1.50,'parcial',31,'Mérida','Libertador','05:00','21:00',10,500,true,true,true,true,true,'activa',8.5950,-71.1600,1620,'36'),
 (14,'BUS-CORO-TER','Terminal de Coro','autobús',1.20,'ninguna',15,'Falcón','Miranda','05:00','21:00',12,350,true,true,true,true,true,'activa',11.4080,-69.6700,12,'42'),
 (15,'BUS-CORO-CER','Parada Av. Josefa Camejo (vía cerrada, demo)','autobús',1.00,'ninguna',17,'Falcón','Miranda','06:00','20:00',15,40,false,false,false,false,false,'en mantenimiento',11.4150,-69.6800,10,''),
 (16,'EMB-TUC-01','Embarcadero de Tucacas','embarcadero',15.00,'ninguna',18,'Falcón','Silva','06:00','17:00',20,150,true,false,true,true,false,'activa',10.7900,-68.3150,0,'44'),
 (17,'BUS-MGT-ASU','Terminal de La Asunción','autobús',1.00,'parcial',20,'Nueva Esparta','Arismendi','05:00','20:00',15,200,true,true,true,true,false,'activa',11.0310,-63.8630,60,'45'),
 (18,'EMB-PAM-01','Puerto de Pampatar','embarcadero',10.00,'parcial',21,'Nueva Esparta','Maneiro','06:00','19:00',30,300,true,true,true,true,true,'activa',10.9990,-63.7960,3,'46'),
 (19,'MTR-VAL-MON','Metro de Valencia - Monumental','metro',0.60,'total',23,'Carabobo','Valencia','05:30','21:30',6,500,true,true,true,true,false,'activa',10.1860,-67.9850,470,''),
 (20,'BUS-VAL-TER','Terminal de Valencia','autobús',1.20,'parcial',23,'Carabobo','Valencia','05:00','22:00',8,600,true,true,true,true,true,'activa',10.1650,-68.0100,485,'28;30'),
 (21,'MTR-MCBO-01','Metro de Maracaibo - Altos de Jalisco','metro',0.50,'total',25,'Zulia','Maracaibo','05:30','21:00',8,400,true,true,true,true,false,'activa',10.6560,-71.6320,8,'49'),
 (22,'BUS-MCBO-TER','Terminal de Maracaibo','autobús',1.00,'parcial',25,'Zulia','Maracaibo','05:00','22:00',10,450,true,true,true,true,true,'fuera de servicio',10.6700,-71.6350,6,'50'),
 (23,'BUS-MAT-TER','Terminal de Maturín','autobús',1.50,'parcial',28,'Monagas','Maturín','05:00','21:00',15,300,true,true,true,true,true,'activa',9.7450,-63.1800,60,'57'),
 (24,'EMB-MOC-01','Embarcadero de Mochima','embarcadero',12.00,'ninguna',30,'Sucre','Mochima','06:00','17:00',20,100,false,false,false,false,false,'activa',10.3490,-64.3320,2,'58'),
 (25,'EMB-CUM-01','Embarcadero de Cumaná','embarcadero',3.00,'parcial',29,'Sucre','Sucre','05:00','18:00',20,150,true,true,true,true,false,'activa',10.4650,-64.1700,2,'59');

INSERT INTO ubicacion (id_ubicacion, latitud, longitud, elevacion)
SELECT 1000 + n, lat, lon, elev FROM t_parada;
INSERT INTO parada_transporte (cod_parada, nombre_descrip, modalidad, tarifa, nivel_adecuacion, id_ubicacion, id_via,
    id_estado, nombre_municipio, hora_apertura, hora_cierre, estado_operativo, frecuencia_min, aforo_max,
    tiene_techo, tiene_iluminacion, tiene_taquilla, tiene_vigilancia, tiene_estacionamiento)
SELECT p.cod, p.nombre, p.modalidad, p.tarifa, p.adecuacion, 1000 + p.n, p.via, e.id_estado, p.municipio,
       p.ap, p.ci, p.estado_op, p.frec, p.aforo, p.techo, p.ilum, p.taq, p.vig, p.estac
  FROM t_parada p JOIN estado e ON e.nombre_estado = p.estado;
INSERT INTO parada_cerca_hito (cod_parada, id_hito)
SELECT p.cod, h::INTEGER FROM t_parada p CROSS JOIN LATERAL unnest(string_to_array(NULLIF(p.hitos, ''), ';')) AS x(h);

-- ---------------------------------------------------------------------
-- Rutas (1-12 fijas, 13-15 dinamicas)
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_ruta (id INTEGER, nombre TEXT, est_o TEXT, mun_o TEXT, est_d TEXT, mun_d TEXT, dur INTEGER,
    nivel TEXT, inicio TIME, narracion TEXT, responsable INTEGER, categorias TEXT, vias TEXT) ON COMMIT DROP;
INSERT INTO t_ruta VALUES
 (1,'Caracas colonial: Plaza Bolívar y Casco Histórico','Distrito Capital','Libertador','Distrito Capital','Libertador',150,'fácil','09:00','Del Capitolio al Panteón Nacional pasando por la plaza, la catedral y la casa natal del Libertador.',7,'Histórico;Arquitectura','1;2;4;3'),
 (2,'Caracas cultural: Los Caobos y Bellas Artes','Distrito Capital','Libertador','Distrito Capital','Libertador',120,'fácil','10:00','Museos, parques y teatros en el corazón cultural de la ciudad.',8,'Cultural;Museos','5;6;3'),
 (3,'Waraira Repano: de la Quinta Anauco a Sabas Nieves','Distrito Capital','Libertador','Miranda','Chacao',240,'moderado','08:00','Del casco urbano a la montaña por teleférico y sendero.',9,'Natural;Aventura','7;8;6'),
 (4,'Mérida: casco histórico y teleférico','Mérida','Libertador','Mérida','Libertador',300,'moderado','08:00','Plaza, catedral y mercado antes de subir en el teleférico más alto del mundo.',10,'Aventura;Recreación','11;12;10'),
 (5,'Los Andes: Jají y laguna de Mucubají','Mérida','Libertador','Mérida','Rangel',480,'difícil','07:00','Pueblo colonial andino y páramo a más de 3.500 metros.',11,'Natural;Aventura','13;14'),
 (6,'Coro: casco colonial y médanos','Falcón','Miranda','Falcón','Miranda',240,'fácil','08:30','Patrimonio de la Humanidad y dunas en un mismo día.',12,'Histórico;Natural','15;16'),
 (7,'Morrocoy: cayos desde Tucacas','Falcón','Silva','Falcón','Silva',360,'moderado','07:00','Travesía en lancha hasta Cayo Sombrero.',13,'Playas;Natural','18;19'),
 (8,'Margarita: castillos y fe','Nueva Esparta','Arismendi','Nueva Esparta','Maneiro',300,'moderado','09:00','Fortalezas coloniales y la basílica de la patrona oriental.',14,'Histórico;Religioso','20;21;21;21'),
 (9,'Valencia histórica','Carabobo','Valencia','Carabobo','Valencia',150,'fácil','09:30','Plaza Bolívar, catedral y teatro municipal.',15,'Histórico;Arquitectura','22;23;24'),
 (10,'Maracaibo: La Chinita y Santa Lucía','Zulia','Maracaibo','Zulia','Maracaibo',180,'fácil','09:00','Devoción, tradición y gastronomía zuliana.',16,'Religioso;Histórico','25;26;25'),
 (11,'Ruta del Guácharo','Monagas','Maturín','Monagas','Caripe',420,'moderado','07:30','De Maturín a la cueva de los guácharos en Caripe.',17,'Natural;Aventura','28;27'),
 (12,'Mochima: castillo cumanés y bahía','Sucre','Sucre','Sucre','Mochima',300,'moderado','08:00','Fortaleza colonial y paseo en lancha por Mochima.',18,'Playas;Histórico','29;30'),
 (13,'Mi día en el centro de Caracas','Distrito Capital','Libertador','Distrito Capital','Libertador',120,'fácil','10:00','Ruta armada por un visitante.',29,'Histórico','1;2'),
 (14,'Tarde de plazas en Valencia','Carabobo','Valencia','Carabobo','Valencia',90,'fácil','15:00','Ruta armada por un visitante.',30,'Histórico;Recreación','22'),
 (15,'Margarita en bicicleta','Nueva Esparta','Arismendi','Nueva Esparta','García',200,'moderado','09:00','Ruta armada por un visitante.',31,'Histórico;Religioso','21');

INSERT INTO ruta (id_ruta, nombre_ruta, id_estado_origen, nombre_municipio_origen, id_estado_destino,
                  nombre_municipio_destino, duracion_min, nivel_dificultad, narracion, horario_inicio)
SELECT r.id, r.nombre, eo.id_estado, r.mun_o, ed.id_estado, r.mun_d, r.dur, r.nivel, r.narracion, r.inicio
  FROM t_ruta r JOIN estado eo ON eo.nombre_estado = r.est_o JOIN estado ed ON ed.nombre_estado = r.est_d;
INSERT INTO ruta_fija (id_ruta, id_guia) SELECT id, responsable FROM t_ruta WHERE id <= 12;
INSERT INTO ruta_dinamica (id_ruta, id_visitante) SELECT id, responsable FROM t_ruta WHERE id > 12;
INSERT INTO prefiere_modalidad (id_ruta, id_modalidad) VALUES (13,1),(13,3),(14,2),(15,2),(15,4);
INSERT INTO clasifica_ruta (id_ruta, id_cat)
SELECT r.id, c.id_cat FROM t_ruta r
 CROSS JOIN LATERAL unnest(string_to_array(r.categorias, ';')) AS x(n) JOIN categoria c ON c.nombre = x.n;

-- Itinerarios: ref numerico = id de hito; ref con letras = codigo de parada
CREATE TEMP TABLE t_item (ruta INTEGER, orden INTEGER, ref TEXT) ON COMMIT DROP;
INSERT INTO t_item VALUES
 (1,1,'MTR-CCS-CAP'),(1,2,'6'),(1,3,'3'),(1,4,'4'),(1,5,'5'),(1,6,'2'),(1,7,'1'),
 (2,1,'MTR-CCS-BEL'),(2,2,'10'),(2,3,'9'),(2,4,'11'),(2,5,'MTR-CCS-PLV'),
 (3,1,'8'),(3,2,'TLF-CCS-MAR'),(3,3,'7'),(3,4,'21'),
 (4,1,'34'),(4,2,'35'),(4,3,'36'),(4,4,'TLF-MER-BAR'),(4,5,'32'),(4,6,'33'),
 (5,1,'BUS-MER-TER'),(5,2,'38'),(5,3,'37'),
 (6,1,'BUS-CORO-TER'),(6,2,'42'),(6,3,'43'),
 (7,1,'EMB-TUC-01'),(7,2,'44'),
 (8,1,'BUS-MGT-ASU'),(8,2,'45'),(8,3,'47'),(8,4,'EMB-PAM-01'),(8,5,'46'),
 (9,1,'MTR-VAL-MON'),(9,2,'28'),(9,3,'30'),(9,4,'29'),
 (10,1,'MTR-MCBO-01'),(10,2,'49'),(10,3,'50'),(10,4,'51'),
 (11,1,'BUS-MAT-TER'),(11,2,'57'),
 (12,1,'EMB-CUM-01'),(12,2,'59'),(12,3,'EMB-MOC-01'),(12,4,'58'),
 (13,1,'3'),(13,2,'4'),(13,3,'13'),(13,4,'15'),
 (14,1,'30'),(14,2,'28'),
 (15,1,'45'),(15,2,'47');
INSERT INTO item_itinerario (id_ruta, nro_orden, tipo_item, id_hito, cod_parada)
SELECT ruta, orden,
       CASE WHEN ref ~ '^[0-9]+$' THEN 'hito' ELSE 'parada' END,
       CASE WHEN ref ~ '^[0-9]+$' THEN ref::INTEGER END,
       CASE WHEN ref ~ '^[0-9]+$' THEN NULL ELSE ref END
  FROM t_item;

-- Un tramo entre cada par de elementos consecutivos, rotando las vias de la ruta
INSERT INTO tramo_ruta (id_ruta, nro_tramo, id_via, orden_inicio, orden_fin)
SELECT r.id, k, (string_to_array(r.vias, ';'))[1 + (k - 1) % cardinality(string_to_array(r.vias, ';'))]::INTEGER, k, k + 1
  FROM t_ruta r
 CROSS JOIN LATERAL generate_series(1, (SELECT count(*) - 1 FROM t_item i WHERE i.ruta = r.id)) AS k;

-- ---------------------------------------------------------------------
-- Servicios de los comercios y su vinculo con las rutas (cerca_de_orden)
-- ---------------------------------------------------------------------
INSERT INTO servicio (id_servicio, codigo, id_comercio, tipologia, descripcion, ubicacion, precio, disponible) VALUES
 (1,'SRV-001',19,'restaurante','Desayuno criollo con café de altura','Esquina de Monjas, Caracas',6.00,true),
 (2,'SRV-002',19,'sanitarios','Baños públicos limpios cerca de la plaza','Plaza Bolívar de Caracas',0.50,true),
 (3,'SRV-003',22,'alquiler de equipos','Alquiler de bicicletas urbanas por hora','Parque Los Caobos',3.00,true),
 (4,'SRV-004',22,'alquiler de equipos','Alquiler de equipo de senderismo','Entrada Sabas Nieves',8.00,true),
 (5,'SRV-005',19,'restaurante','Menú ejecutivo con jugos naturales','Av. Universidad, Caracas',7.50,true),
 (6,'SRV-006',20,'restaurante','Pastelitos andinos y trucha','Mercado Principal de Mérida',5.00,true),
 (7,'SRV-007',20,'sanitarios','Baños junto a la Plaza Bolívar de Mérida','Plaza Bolívar de Mérida',0.50,true),
 (8,'SRV-008',21,'hospedaje','Habitación con desayuno en el páramo','Laguna de Mucubají',40.00,true),
 (9,'SRV-009',21,'restaurante','Sopa de trigo y trucha','Laguna de Mucubají',9.00,true),
 (10,'SRV-010',20,'alquiler de equipos','Abrigos y guantes para el teleférico','Estación Barinitas',4.00,true),
 (11,'SRV-011',23,'artesanía','Tejidos y alfarería falconiana','Casco colonial de Coro',10.00,true),
 (12,'SRV-012',23,'sanitarios','Baños para visitantes del casco colonial','Casco colonial de Coro',0.50,true),
 (13,'SRV-013',24,'transporte especializado','Lancha a Cayo Sombrero, ida y vuelta','Embarcadero de Tucacas',20.00,true),
 (14,'SRV-014',24,'alquiler de equipos','Snorkel y chaleco salvavidas','Embarcadero de Tucacas',7.00,true),
 (15,'SRV-015',25,'restaurante','Pescado fresco frente al mar','Pampatar',15.00,true),
 (16,'SRV-016',25,'sanitarios','Baños junto al Castillo de Santa Rosa','La Asunción',0.50,true),
 (17,'SRV-017',26,'restaurante','Dulces típicos y café','Plaza Bolívar de Valencia',4.00,true),
 (18,'SRV-018',26,'sanitarios','Baños junto al Teatro Municipal','Valencia',0.50,true),
 (19,'SRV-019',27,'restaurante','Patacón zuliano y chivo en coco','Barrio Santa Lucía',8.00,true),
 (20,'SRV-020',27,'artesanía','Mochilas y tejidos wayuu','Parque La Marina',12.00,true),
 (21,'SRV-021',28,'restaurante','Pescado y mariscos de Mochima','Mochima',10.00,true),
 (22,'SRV-022',28,'transporte especializado','Paseo en lancha por la bahía','Embarcadero de Mochima',18.00,true),
 (23,'SRV-023',24,'sanitarios','Baños en Cayo Sombrero','Cayo Sombrero',1.00,false),
 (24,'SRV-024',25,'alquiler de equipos','Alquiler de bicicletas en Margarita','La Asunción',6.00,true);
INSERT INTO servicio_ruta (id_servicio, id_ruta, cerca_de_orden) VALUES
 (1,1,3),(2,1,3),(2,13,1),(3,2,3),(4,3,4),(5,2,4),(5,1,5),(6,4,3),(7,4,1),(8,5,3),(9,5,3),(10,4,4),
 (11,6,2),(12,6,2),(13,7,1),(14,7,1),(23,7,2),(15,8,5),(16,8,2),(24,15,1),(24,8,1),(17,9,3),(17,14,1),
 (18,9,2),(19,10,3),(20,10,4),(21,12,4),(22,12,3);

-- ---------------------------------------------------------------------
-- Experiencias promocionales (algunas ya vencidas, para probar la vigencia)
-- ---------------------------------------------------------------------
INSERT INTO experiencia (id_experiencia, titulo, fecha_activacion, descripcion, precio_total, cupo_minimo,
    cupo_maximo, descuento, fecha_vencimiento, cod_promocional, id_ruta, id_guia, id_comercio) VALUES
 (1,'Caracas colonial con café','2026-10-05','Recorrido guiado por el casco histórico con desayuno criollo incluido.',20.00,2,12,15,'2027-01-31','CCSCAFE15',1,7,19),
 (2,'Mérida en teleférico','2026-10-10','Ascenso en teleférico con almuerzo de trucha y abrigo incluido.',55.00,2,15,10,'2027-02-28','MERTELE10',4,10,20),
 (3,'Páramo y trucha en Mucubají','2026-10-15','Jornada de páramo con almuerzo y opción de hospedaje.',70.00,2,8,0,'2027-01-15',NULL,5,11,21),
 (4,'Coro patrimonial y artesanía','2026-11-01','Casco colonial, médanos y taller de artesanía.',25.00,1,10,5,'2026-12-31','CORO5',6,12,23),
 (5,'Cayo Sombrero todo incluido','2026-11-05','Lancha, snorkel y baños incluidos.',45.00,2,20,20,'2027-03-15','CAYO20',7,13,24),
 (6,'Margarita histórica y marina','2026-10-20','Castillos, basílica y almuerzo frente al mar.',38.00,2,14,10,'2026-12-20','MARGA10',8,14,25),
 (7,'Chinita y sabores del Zulia','2026-09-20','Visita a la basílica y degustación zuliana.',18.00,2,25,12,'2026-11-10','ZULIA12',10,16,27),
 (8,'Mochima en lancha','2026-09-25','Castillo de San Antonio y paseo en lancha.',40.00,2,12,0,'2026-11-30',NULL,12,18,28);
INSERT INTO experiencia_hito (id_experiencia, id_hito) VALUES
 (1,3),(1,4),(1,2),(2,32),(2,34),(3,37),(3,38),(4,42),(4,43),(5,44),(6,45),(6,46),(6,47),(7,49),(8,58);
INSERT INTO experiencia_servicio (id_experiencia, id_servicio) VALUES
 (1,1),(2,6),(2,10),(3,8),(3,9),(4,11),(5,13),(5,14),(6,15),(7,19),(8,22);

COMMIT;
