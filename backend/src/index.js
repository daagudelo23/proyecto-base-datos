// API de RutasVenezuela. Arranque:  npm start   (desde la carpeta backend)
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { pool } from './db.js';
import { rutasAuth, requiereAuth } from './auth.js';
import { manejadorErrores } from './errores.js';
import { rutasCatalogos } from './rutas/catalogos.js';
import { rutasHitos } from './rutas/hitos.js';
import { rutasRutas } from './rutas/rutas.js';
import { rutasReportes } from './rutas/reportes.js';
import { rutasTerritorio } from './rutas/territorio.js';
import { rutasOpciones } from './rutas/opciones.js';
import {
  rutasVias, rutasParadas, rutasServicios, rutasExperiencias, rutasRecursos, rutasAnclajes,
  rutasActividades, rutasVisitas, rutasEvaluaciones,
} from './rutas/gestion.js';
import { rutasIncidencias } from './rutas/incidencias.js';
import { rutasRecorridos } from './rutas/recorridos.js';
import { rutasCredenciales } from './rutas/credenciales.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/salud', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ estado: 'ok' });
  } catch {
    res.status(503).json({ estado: 'sin conexión con la base de datos' });
  }
});

app.use('/api/auth', rutasAuth);
// Todo lo demas exige sesion iniciada
app.use('/api/catalogos', requiereAuth, rutasCatalogos);
app.use('/api/hitos', requiereAuth, rutasHitos);
app.use('/api/rutas', requiereAuth, rutasRutas);
app.use('/api/reportes', requiereAuth, rutasReportes);
app.use('/api/territorio', requiereAuth, rutasTerritorio);   // modulo de Salome
app.use('/api/opciones', requiereAuth, rutasOpciones);
app.use('/api/vias', requiereAuth, rutasVias);
app.use('/api/paradas', requiereAuth, rutasParadas);
app.use('/api/servicios', requiereAuth, rutasServicios);
app.use('/api/experiencias', requiereAuth, rutasExperiencias);
app.use('/api/recursos', requiereAuth, rutasRecursos);
app.use('/api/anclajes', requiereAuth, rutasAnclajes);
app.use('/api/actividades', requiereAuth, rutasActividades);
app.use('/api/visitas', requiereAuth, rutasVisitas);
app.use('/api/evaluaciones', requiereAuth, rutasEvaluaciones);
app.use('/api/incidencias', requiereAuth, rutasIncidencias);
app.use('/api/recorridos', requiereAuth, rutasRecorridos);
app.use('/api/credenciales', requiereAuth, rutasCredenciales);

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta de la API no encontrada.' }));
app.use(manejadorErrores);

app.listen(config.puerto, () => {
  console.log(`API de RutasVenezuela escuchando en http://localhost:${config.puerto}`);
});
