// Convierte errores de PostgreSQL en respuestas HTTP comprensibles.
export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

export function manejadorErrores(err, req, res, _next) {
  if (err instanceof ErrorHttp) return res.status(err.estado).json({ error: err.message });

  switch (err.code) {
    case '42501': // privilegio insuficiente o politica RLS
      return res.status(403).json({ error: 'No tienes permiso para esta operación.' });
    case '23505': // unicidad
      return res.status(409).json({ error: 'Ya existe un registro con esos datos.', detalle: err.detail });
    case '23503': // llave foranea
      return res.status(409).json({ error: 'El registro está relacionado con otros datos.', detalle: err.detail });
    case '23502': // NOT NULL
      return res.status(400).json({ error: `Falta un dato obligatorio: ${err.column || ''}`.trim() });
    case '23514': // check o regla de negocio lanzada desde un trigger (RAISE EXCEPTION)
    case 'P0001':
      return res.status(422).json({ error: err.message });
    case '22P02': case '22007': case '22003': case '22008':
      return res.status(400).json({ error: 'Alguno de los valores enviados no tiene el formato correcto.' });
    default:
      console.error(err);
      return res.status(500).json({ error: 'Error interno del servidor.' });
  }
}
