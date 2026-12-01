-- =====================================================================
-- RutasVenezuela - Script 10: datos de prueba - realidad aumentada, actividades e incidencias
-- Los recursos 3D son nombres de archivo de demostracion (no existen como archivos reales).
-- Autoria: realidad aumentada: Daniel Agudelo; actividades e incidencias: Salome Alburjas.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- Recursos tridimensionales y puntos de anclaje de realidad aumentada
-- ---------------------------------------------------------------------
INSERT INTO recurso_tridimensional (id_recurso, nombre_arch, tipo_formato, tamano_bytes) VALUES
 (1,'panteon_nacional_reconstruccion.glb','glb',18500000),
 (2,'casa_natal_bolivar_1783.glb','glb',12400000),
 (3,'catedral_caracas_fachada_colonial.glb','glb',15200000),
 (4,'capitolio_original_1873.gltf','gltf',9800000),
 (5,'teleferico_merida_estacion_barinitas.glb','glb',7200000),
 (6,'castillo_santa_rosa_asuncion.glb','glb',11300000),
 (7,'castillo_san_carlos_borromeo.obj','obj',22000000),
 (8,'casco_colonial_coro_maqueta.glb','glb',25400000),
 (9,'cueva_guacharo_galeria_principal.glb','glb',31000000),
 (10,'salto_angel_cascada.glb','glb',41000000),
 (11,'catedral_valencia_interior.gltf','gltf',13600000),
 (12,'basilica_chinita_original.glb','glb',10100000);

CREATE TEMP TABLE t_anclaje (n INTEGER, recurso INTEGER, hito INTEGER, dlat NUMERIC, dlon NUMERIC, alt NUMERIC,
    azimut NUMERIC, incl NUMERIC, rot NUMERIC, radio NUMERIC, escala NUMERIC) ON COMMIT DROP;
INSERT INTO t_anclaje VALUES
 (1,1,1,0.00010,0.00005,1.5,180,0,0,25,1.00),
 (2,1,1,-0.00008,0.00012,1.5,90,5,0,20,0.80),
 (3,2,2,0.00005,-0.00005,1.2,270,0,15,15,1.00),
 (4,3,4,0.00008,0.00003,1.5,0,0,0,30,1.20),
 (5,4,6,-0.00005,0.00007,2.0,45,0,0,35,1.00),
 (6,5,32,0.00004,0.00004,1.6,120,10,0,40,0.90),
 (7,5,33,0.00006,-0.00003,1.6,300,10,0,25,0.90),
 (8,6,45,0.00007,0.00006,1.5,200,0,10,30,1.00),
 (9,7,46,-0.00009,0.00004,1.8,150,0,0,50,1.50),
 (10,8,42,0.00012,0.00008,1.5,60,0,0,60,2.00),
 (11,9,57,0.00003,0.00003,1.0,0,-10,0,20,0.70),
 (12,10,61,0.00020,0.00010,3.0,330,15,0,200,5.00),
 (13,11,28,-0.00004,0.00006,1.5,90,0,0,25,1.00),
 (14,12,49,0.00006,0.00002,1.5,240,0,5,30,1.10);
INSERT INTO ubicacion (id_ubicacion, latitud, longitud, elevacion)
SELECT 2000 + a.n, u.latitud + a.dlat, u.longitud + a.dlon, u.elevacion
  FROM t_anclaje a JOIN hito h ON h.id_hito = a.hito JOIN ubicacion u ON u.id_ubicacion = h.id_ubicacion;
INSERT INTO pto_anclaje (id_anclaje, id_recurso, id_hito, id_ubicacion, altitud_suelo, azimut, inclinacion,
                         rotacion, radio_activacion_m, escala)
SELECT n, recurso, hito, 2000 + n, alt, azimut, incl, rot, radio, escala FROM t_anclaje;

-- ---------------------------------------------------------------------
-- Actividades culturales programadas en hitos
-- ---------------------------------------------------------------------
INSERT INTO actividad_cultural (id_actividad, id_hito, nombre, descripcion, fecha_hora_inicio, fecha_hora_fin) VALUES
 (1,11,'Concierto sinfónico de temporada','Orquesta sinfónica con repertorio navideño.','2026-12-12 19:00','2026-12-12 21:30'),
 (2,10,'Exposición: arte moderno venezolano','Muestra colectiva de pintura y escultura.','2026-11-20 10:00','2027-01-20 17:00'),
 (3,3,'Gaitas en la Plaza Bolívar','Agrupaciones gaiteras de la ciudad.','2026-12-18 18:00','2026-12-18 21:00'),
 (4,4,'Misa de aguinaldo','Celebración tradicional previa a la Navidad.','2026-12-16 05:30','2026-12-16 07:00'),
 (5,34,'Feria de artesanía andina','Productores y artesanos de los Andes.','2026-12-05 09:00','2026-12-05 18:00'),
 (6,36,'Mercado nocturno de dulces típicos','Dulces de leche, de frutas y conservas.','2026-12-20 17:00','2026-12-20 22:00'),
 (7,42,'Festival de las dunas','Música, danza y gastronomía falconiana.','2027-01-10 10:00','2027-01-10 20:00'),
 (8,47,'Procesión de la Inmaculada','Procesión con imágenes de la Virgen.','2026-12-08 08:00','2026-12-08 20:00'),
 (9,49,'Fiestas de La Chinita','Celebración en honor a la Virgen de Chiquinquirá.','2026-11-18 06:00','2026-11-18 22:00'),
 (10,28,'Concierto en la Catedral de Valencia','Coro y órgano.','2026-12-19 18:00','2026-12-19 20:00'),
 (11,29,'Reapertura del Teatro Municipal','Función inaugural tras la restauración.','2027-02-01 19:00','2027-02-01 22:00'),
 (12,45,'Recorrido nocturno por el Castillo de Santa Rosa','Visita guiada con antorchas.','2026-12-26 19:00','2026-12-26 21:00'),
 (13,57,'Jornada de espeleología familiar','Descenso guiado a la galería principal.','2026-12-13 09:00','2026-12-13 14:00'),
 (14,61,'Observación de aves en Canaima','Salida de amanecer con guía especializado.','2027-01-24 06:00','2027-01-24 10:00'),
 (15,1,'Guardia de honor y ofrenda floral','Acto conmemorativo en el Panteón Nacional.','2026-12-17 10:00','2026-12-17 11:30'),
 (16,63,'Feria del Orinoco','Gastronomía y música llanera y guayanesa.','2026-12-28 09:00','2026-12-28 20:00');

-- ---------------------------------------------------------------------
-- Incidencias (reportadas por visitantes, guias, comercios e instituciones)
--   * Los reportes de visitantes y guias entran como 'preliminar' (regla F.1) y luego una
--     institucion los verifica o cierra.
--   * Las instituciones registran reportes ya activos o resueltos.
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_inc (num INTEGER, tipo TEXT, det TIMESTAMP, est TIMESTAMP, pror TIMESTAMP, just TEXT,
    narr TEXT, nivel TEXT, gen INTEGER, final TEXT, verif INTEGER, cierra INTEGER, obj TEXT, obj_id INTEGER) ON COMMIT DROP;
INSERT INTO t_inc VALUES
 (1,'derrumbe','2026-11-25 08:30','2026-12-20 18:00',NULL,NULL,'Derrumbe parcial en el sendero hacia Sabas Nieves.','crítico',29,'activo',1,NULL,'via',7),
 (2,'restauración','2026-11-10 09:00','2027-01-30 18:00',NULL,NULL,'Trabajos de restauración en la fachada de la casa natal.','medio',1,'activo',1,NULL,'hito',2),
 (3,'falla de suministro','2026-11-28 14:00','2026-12-05 18:00',NULL,NULL,'Sin energía eléctrica en las salas del museo.','bajo',7,'preliminar',NULL,NULL,'hito',5),
 (4,'derrumbe','2026-11-20 07:00','2026-12-15 18:00',NULL,NULL,'Caída de rocas en el sendero hacia Jají.','crítico',11,'activo',2,NULL,'via',14),
 (5,'manifestación','2026-10-05 08:00','2026-10-06 20:00',NULL,NULL,'Cierre temporal de la avenida por una manifestación.','bajo',1,'resuelto',1,1,'via',3),
 (6,'obras','2026-11-01 08:00','2026-11-15 18:00',NULL,NULL,'Reparación del pavimento en la calle del casco.','medio',3,'activo',3,NULL,'via',17),
 (7,'obras','2026-11-10 08:00','2026-12-01 18:00','2026-12-20 18:00','Retraso en la entrega de materiales.','Reasfaltado de la vía de acceso al teatro.','medio',4,'activo',4,NULL,'via',24),
 (8,'restauración','2026-11-15 09:00','2027-02-01 18:00',NULL,NULL,'Restauración integral del Teatro Municipal.','medio',4,'activo',4,NULL,'hito',29),
 (9,'falla mecánica','2026-11-29 10:00','2026-12-10 18:00',NULL,NULL,'Mantenimiento correctivo del sistema de cables del teleférico.','crítico',1,'activo',1,NULL,'hito',7),
 (10,'basura acumulada','2026-11-27 11:00','2026-12-04 18:00',NULL,NULL,'Acumulación de residuos en la orilla de la playa.','bajo',80,'preliminar',NULL,NULL,'hito',25),
 (11,'bache','2026-11-30 09:00','2026-12-07 18:00',NULL,NULL,'Bache profundo frente al mercado.','bajo',20,'preliminar',NULL,NULL,'via',11),
 (12,'inundación','2026-10-20 06:00','2026-10-25 18:00',NULL,NULL,'Inundación de un tramo de la avenida tras fuertes lluvias.','medio',70,'resuelto',2,2,'via',10),
 (13,'cierre por obras','2026-11-22 08:00','2027-01-10 18:00',NULL,NULL,'Obras de ampliación que cierran la calle por completo.','crítico',1,'activo',1,NULL,'via',9),
 (14,'oleaje peligroso','2026-11-29 15:00','2026-12-02 18:00',NULL,NULL,'Oleaje fuerte; bañistas en riesgo.','medio',55,'preliminar',NULL,NULL,'hito',48),
 (15,'cierre por lluvias','2026-11-26 07:00','2026-12-12 18:00',NULL,NULL,'Acceso restringido a la cueva por crecida del río interior.','medio',5,'activo',5,NULL,'hito',57),
 (16,'cierre del mercado','2026-08-10 08:00','2026-09-30 18:00',NULL,NULL,'Mercado cerrado por saneamiento general.','medio',1,'resuelto',1,1,'hito',13),
 (17,'señalización faltante','2026-11-24 10:00','2026-12-08 18:00',NULL,NULL,'Faltan carteles informativos en el castillo.','bajo',40,'preliminar',NULL,NULL,'hito',31);

INSERT INTO incidencia (num_reporte, tipo_incidencia, fecha_hora_deteccion, fecha_estimada_resolucion,
    fecha_prorroga, justificacion_prorroga, narrativa, estado_reporte, nivel, id_usuario_genera,
    id_inst_verifica, id_inst_cierra)
SELECT num, tipo, det, est, pror, just, narr,
       CASE WHEN gen <= 6 THEN final ELSE 'preliminar' END, nivel, gen,
       CASE WHEN gen <= 6 AND final <> 'preliminar' THEN verif END,
       CASE WHEN gen <= 6 AND final = 'resuelto' THEN cierra END
  FROM t_inc;
INSERT INTO incidencia_hito (num_reporte, id_hito) SELECT num, obj_id FROM t_inc WHERE obj = 'hito';
INSERT INTO incidencia_via  (num_reporte, id_via)  SELECT num, obj_id FROM t_inc WHERE obj = 'via';

-- Verificacion o cierre institucional de reportes hechos por usuarios regulares
UPDATE incidencia i
   SET estado_reporte = t.final,
       id_inst_verifica = t.verif,
       id_inst_cierra = CASE WHEN t.final = 'resuelto' THEN t.cierra END
  FROM t_inc t
 WHERE t.num = i.num_reporte AND t.gen > 6 AND t.final <> 'preliminar';

COMMIT;
