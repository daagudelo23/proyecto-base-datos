import { HttpErrorResponse } from '@angular/common/http';

// Convierte un error HTTP en un texto amigable para mostrar en pantalla.
export function textoError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No hay conexión con el servidor. ¿Está encendida la API?';
    return e.error?.error || `Error ${e.status}`;
  }
  return 'Ocurrió un error inesperado.';
}

// Formatea un valor de una celda segun el tipo de columna.
export function formatear(valor: unknown, tipo: string | undefined): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  switch (tipo) {
    case 'numero': return Number(valor).toLocaleString('es-VE');
    case 'decimal': return Number(valor).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'moneda': return Number(valor).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'porcentaje': return `${Number(valor).toLocaleString('es-VE', { maximumFractionDigits: 1 })} %`;
    case 'fecha': return new Date(String(valor)).toLocaleDateString('es-VE');
    case 'fechahora': return new Date(String(valor)).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' });
    case 'booleano': return valor ? 'Sí' : 'No';
    default: return String(valor);
  }
}
