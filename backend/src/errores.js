// Convierte errores de PostgreSQL en respuestas HTTP comprensibles.
export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

// Mensajes en espanol para restricciones concretas del modulo Territorio y Categorias (Autor: Salome Alburjas)
const MENSAJES_RESTRICCION = {
  uq_estado_nombre: 'Ya existe un estado con ese nombre.',
  uq_categoria_nombre: 'Ya existe una categoría con ese nombre.',
  fk_municipio_estado: 'No se puede borrar el estado porque tiene municipios.',
  fk_clasif_hito_cat: 'No se puede borrar la categoría porque está asignada a hitos.',
  fk_clasif_ruta_cat: 'No se puede borrar la categoría porque está asignada a rutas.',
};

export function manejadorErrores(err, req, res, _next) {
  if (err instanceof ErrorHttp) return res.status(err.estado).json({ error: err.message });

  if ((err.code === '23505' || err.code === '23503') && MENSAJES_RESTRICCION[err.constraint]) {
    return res.status(409).json({ error: MENSAJES_RESTRICCION[err.constraint], detalle: err.detail });
  }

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
