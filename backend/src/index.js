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

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta de la API no encontrada.' }));
app.use(manejadorErrores);

app.listen(config.puerto, () => {
  console.log(`API de RutasVenezuela escuchando en http://localhost:${config.puerto}`);
});
