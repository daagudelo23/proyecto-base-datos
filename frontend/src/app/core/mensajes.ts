import { HttpErrorResponse } from '@angular/common/http';

// Convierte un error HTTP en un texto amigable para mostrar en pantalla.
export function textoError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No hay conexión con el servidor. ¿Está encendida la API?';
    return e.error?.error || `Error ${e.status}`;
  }
  return 'Ocurrió un error inesperado.';
}

// La API entrega las fechas como texto (AAAA-MM-DD o AAAA-MM-DD HH:MM:SS) sin zona horaria: se interpretan
// como hora local para que no se corra el dia.
function aFecha(v: string): Date {
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  return new Date(v);
}

// Formatea un valor de una celda segun el tipo de columna.
export function formatear(valor: unknown, tipo: string | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  switch (tipo) {
    case 'numero': return Number(valor).toLocaleString('es-VE');
    case 'decimal': return Number(valor).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'moneda': return Number(valor).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'porcentaje': return `${Number(valor).toLocaleString('es-VE', { maximumFractionDigits: 1 })} %`;
    case 'fecha': return aFecha(String(valor)).toLocaleDateString('es-VE');
    case 'fechahora': return aFecha(String(valor)).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' });
    case 'booleano': return valor ? 'Sí' : 'No';
    default: return String(valor);
  }
}
