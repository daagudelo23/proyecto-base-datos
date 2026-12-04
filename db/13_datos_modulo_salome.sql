-- =====================================================================
-- RutasVenezuela - Script 13: datos de prueba del modulo Territorio y Categorias
-- (Autor: Salome Alburjas)
-- Ejecutar despues de 01 a 12 (y antes de 99_post_carga.sql, que reajusta las secuencias).
-- Es una transaccion (BEGIN ... COMMIT) porque las reglas "al menos uno" (estado con municipio, hito con
-- categoria) se validan al COMMIT. No modifica ni borra nada de los scripts anteriores: solo agrega.
--
-- Contenido:
--   * 4 categorias nuevas (ids 12 a 15). La 15 ("Turismo comunitario") queda SIN USAR, para probar que
--     editar y borrar categorias funciona; las otras tres se asignan a hitos y a rutas existentes.
--   * Municipios y parroquias reales en los estados que tenian menos: Delta Amacuro, La Guaira, Apure y Cojedes.
--   * 8 hitos nuevos (ids 73 a 80; ubicaciones 2015 a 2022) que cubren los 4 estados operativos.
-- NOTA: los lugares son reales; las coordenadas, elevaciones, horarios y estados operativos son APROXIMADOS o
-- FICTICIOS y se usan solo con fines de demostracion.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- Categorias nuevas
-- ---------------------------------------------------------------------
INSERT INTO categoria (id_cat, nombre) VALUES
 (12, 'Ecoturismo'), (13, 'Observación de fauna'), (14, 'Senderismo'), (15, 'Turismo comunitario');

-- ---------------------------------------------------------------------
-- Municipios (La Guaira solo tiene el municipio Vargas: se agregan sus parroquias)
-- ---------------------------------------------------------------------
INSERT INTO municipio (id_estado, nombre_municipio)
SELECT e.id_estado, x.municipio
  FROM (VALUES ('Delta Amacuro','Antonio Díaz'), ('Delta Amacuro','Casacoima'),
               ('Apure','Achaguas'), ('Apure','Muñoz'), ('Apure','Rómulo Gallegos'),
               ('Cojedes','Girardot'), ('Cojedes','Lima Blanco')) AS x(estado, municipio)
  JOIN estado e ON e.nombre_estado = x.estado;

-- ---------------------------------------------------------------------
-- Parroquias
-- ---------------------------------------------------------------------
INSERT INTO parroquia (id_estado, nombre_municipio, nombre_parroquia)
SELECT e.id_estado, x.municipio, x.parroquia
  FROM (VALUES
    ('Delta Amacuro','Antonio Díaz','Curiapo'), ('Delta Amacuro','Antonio Díaz','Almirante Luis Brión'),
    ('Delta Amacuro','Antonio Díaz','Francisco Aniceto Lugo'), ('Delta Amacuro','Antonio Díaz','Manuel Renaud'),
    ('Delta Amacuro','Antonio Díaz','Padre Barral'), ('Delta Amacuro','Antonio Díaz','Santos de Abelgas'),
    ('Delta Amacuro','Casacoima','Imataca'), ('Delta Amacuro','Casacoima','Juan Bautista Arismendi'),
    ('Delta Amacuro','Casacoima','Manuel Piar'), ('Delta Amacuro','Casacoima','Rómulo Gallegos'),
    ('La Guaira','Vargas','Caraballeda'), ('La Guaira','Vargas','Carayaca'), ('La Guaira','Vargas','Carlos Soublette'),
    ('La Guaira','Vargas','Caruao'), ('La Guaira','Vargas','Urimare'),
    ('Apure','Achaguas','Achaguas'), ('Apure','Achaguas','Apurito'), ('Apure','Achaguas','El Yagual'),
    ('Apure','Achaguas','Guachara'), ('Apure','Achaguas','Mucuritas'), ('Apure','Achaguas','Queseras del Medio'),
    ('Apure','Muñoz','Bruzual'), ('Apure','Muñoz','Mantecal'), ('Apure','Muñoz','Quintero'),
    ('Apure','Muñoz','Rincón Hondo'), ('Apure','Muñoz','San Vicente'),
    ('Apure','Rómulo Gallegos','Elorza'), ('Apure','Rómulo Gallegos','La Trinidad de Orichuna'),
    ('Cojedes','Girardot','El Baúl'), ('Cojedes','Girardot','Sucre'),
    ('Cojedes','Lima Blanco','Macapo'), ('Cojedes','Lima Blanco','La Aguadita')
  ) AS x(estado, municipio, parroquia)
  JOIN estado e ON e.nombre_estado = x.estado;

-- ---------------------------------------------------------------------
-- Hitos nuevos (n = id del hito; su ubicacion es 2014 + (n - 72))
-- ---------------------------------------------------------------------
CREATE TEMP TABLE t_hito_salome (
    n INTEGER, estado TEXT, municipio TEXT, parroquia TEXT, nombre TEXT,
    lat NUMERIC, lon NUMERIC, elev NUMERIC, estado_op TEXT, libre BOOLEAN,
    apertura TIME, cierre TIME, categorias TEXT) ON COMMIT DROP;
INSERT INTO t_hito_salome VALUES
 (73,'Apure','Muñoz','Mantecal','Hato El Cedral',7.5667,-69.1167,85,'disponible',false,'06:00','18:00','Ecoturismo;Observación de fauna;Natural'),
 (74,'Apure','Rómulo Gallegos','Elorza','Parque Nacional Santos Luzardo (acceso por Elorza)',7.0517,-69.5083,90,'clausurado temporalmente',false,'07:00','17:00','Ecoturismo;Observación de fauna;Natural'),
 (75,'Cojedes','Girardot','El Baúl','Hato Piñero',8.9100,-68.2200,120,'disponible',false,'06:00','18:00','Ecoturismo;Observación de fauna;Natural'),
 (76,'Cojedes','Tinaquillo','Tinaquillo','Plaza Bolívar de Tinaquillo',9.9167,-68.3000,150,'disponible',true,NULL,NULL,'Histórico;Recreación'),
 (77,'Delta Amacuro','Antonio Díaz','Curiapo','Delta del Orinoco: Curiapo y caños warao',8.5667,-61.9833,5,'disponible',false,'07:00','16:00','Ecoturismo;Cultural;Natural'),
 (78,'Delta Amacuro','Casacoima','Imataca','Reserva Forestal de Imataca',8.3000,-61.6000,300,'cerrado permanentemente',false,'08:00','15:00','Ecoturismo;Senderismo;Natural'),
 (79,'La Guaira','Vargas','Caruao','Playa Care (Caruao)',10.5833,-66.3300,3,'disponible',true,NULL,NULL,'Playas;Recreación'),
 (80,'La Guaira','Vargas','Naiguatá','Pico Naiguatá (Parque Nacional El Ávila)',10.5439,-66.7500,2765,'en restauración',false,'06:00','14:00','Senderismo;Aventura;Natural');

INSERT INTO ubicacion (id_ubicacion, latitud, longitud, elevacion)
SELECT 2014 + (n - 72), lat, lon, elev FROM t_hito_salome;

INSERT INTO hito (id_hito, id_estado, nombre_municipio, nombre_parroquia, nombre, id_ubicacion,
                  estado_operativo, fecha_estado_operativo, libre_acceso, hora_apertura, hora_cierre)
SELECT t.n, e.id_estado, t.municipio, t.parroquia, t.nombre, 2014 + (t.n - 72), t.estado_op,
       CASE WHEN t.estado_op = 'disponible' THEN CURRENT_DATE - 200 ELSE CURRENT_DATE - ((t.n * 7) % 90 + 20) END,
       t.libre, t.apertura, t.cierre
  FROM t_hito_salome t JOIN estado e ON e.nombre_estado = t.estado;

INSERT INTO clasifica_hito (id_hito, id_cat)
SELECT t.n, c.id_cat
  FROM t_hito_salome t
 CROSS JOIN LATERAL unnest(string_to_array(t.categorias, ';')) AS x(nombre_cat)
  JOIN categoria c ON c.nombre = x.nombre_cat;

-- ---------------------------------------------------------------------
-- Categorias nuevas asignadas a rutas existentes (3 Waraira Repano, 5 Los Andes, 11 Ruta del Guacharo)
-- ---------------------------------------------------------------------
INSERT INTO clasifica_ruta (id_ruta, id_cat) VALUES
 (3, 12), (5, 12), (11, 12),     -- Ecoturismo
 (11, 13),                       -- Observacion de fauna
 (3, 14), (5, 14);               -- Senderismo

COMMIT;
