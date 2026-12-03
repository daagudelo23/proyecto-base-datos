// Recorridos realizados por un visitante sobre una ruta: iniciar, finalizar o cancelar.
// Un recorrido completado y verificado habilita al visitante a evaluar la ruta (regla D.8, trigger fn_evaluacion_reglas).
import express from 'express';
import { conUsuario } from '../db.js';
import { ErrorHttp } from '../errores.js';
import { entero } from '../listado.js';
import { ahoraLocal } from '../crud.js';
import { montarCrud } from '../crud.js';

export const rutasRecorridos = express.Router();

montarCrud(rutasRecorridos, {
  tabla: 'recorrido_realizado', pk: 'id_recorrido', perfiles: ['visitante'],
  mios: { perfiles: ['visitante'], columna: 'id_visitante' },
  desde: `(SELECT rr.id_recorrido, rr.id_ruta, r.nombre_ruta AS ruta, rr.fecha_hora_inicio, rr.fecha_hora_fin,
                  rr.estado_recorrido, rr.verificado, rr.id_visitante
             FROM recorrido_realizado rr JOIN ruta r ON r.id_ruta = rr.id_ruta) AS t`,
  columnas: ['id_recorrido', 'ruta', 'fecha_hora_inicio', 'fecha_hora_fin', 'estado_recorrido', 'verificado'],
  buscarEn: ['ruta', 'estado_recorrido'],
  filtros: [{ param: 'estado_recorrido' }],
  orden: 'fecha_hora_inicio',
  campos: {
    id_visitante: { tipo: 'entero', requerido: true, forzado: ['visitante'], soloCrear: true },
    id_ruta: { tipo: 'entero', requerido: true, etiqueta: 'Ruta', soloCrear: true },
    fecha_hora_inicio: { tipo: 'fechahora', ahora: true },
    estado_recorrido: { tipo: 'texto', fijo: 'en curso' },
    verificado: { tipo: 'bool', fijo: false },
  },
});

function cambiarEstado(estado, fin, verificado, mensaje) {
  return async (req, res, next) => {
    try {
      const id = entero(req.params.id, 'id');
      await conUsuario(req.usuario, async (c) => {
        const r = await c.query(
          `UPDATE recorrido_realizado SET estado_recorrido = $2, fecha_hora_fin = $3, verificado = $4
            WHERE id_recorrido = $1 AND estado_recorrido = 'en curso'`,
          [id, estado, fin ? ahoraLocal() : null, verificado]);
        if (!r.rowCount) throw new ErrorHttp(409, 'Solo puedes cambiar un recorrido tuyo que esté en curso.');
      });
      res.json({ ok: true, mensaje });
    } catch (e) { next(e); }
  };
}

// POST /api/recorridos/:id/finalizar -> completado y verificado (permite evaluar la ruta)
rutasRecorridos.post('/:id/finalizar', cambiarEstado('completado', true, true, 'Recorrido completado. Ya puedes evaluar la ruta.'));
// POST /api/recorridos/:id/cancelar
rutasRecorridos.post('/:id/cancelar', cambiarEstado('cancelado', false, false, 'Recorrido cancelado.'));
