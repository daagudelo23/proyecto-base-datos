// Agrega el token a cada llamada a la API y cierra la sesion si el servidor responde 401.
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Sesion } from './sesion';

export const interceptorAuth: HttpInterceptorFn = (req, next) => {
  const sesion = inject(Sesion);
  const token = sesion.token();
  const peticion = token && req.url.startsWith('/api') ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(peticion).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && !req.url.includes('/auth/login') && sesion.activa()) sesion.cerrar();
      return throwError(() => e);
    }),
  );
};
