import { Routes } from '@angular/router';
import { guardiaSesion } from './core/guardia-sesion';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./paginas/login').then((m) => m.Login) },
  { path: 'registro', loadComponent: () => import('./paginas/registro').then((m) => m.Registro) },
  {
    path: '',
    canActivate: [guardiaSesion],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'inicio', loadComponent: () => import('./paginas/inicio').then((m) => m.Inicio) },
      { path: 'hitos', loadComponent: () => import('./paginas/hitos').then((m) => m.Hitos) },
      { path: 'hitos/:id', loadComponent: () => import('./paginas/hito-detalle').then((m) => m.HitoDetalle) },
      { path: 'rutas', loadComponent: () => import('./paginas/rutas').then((m) => m.Rutas) },
      { path: 'rutas/nueva', loadComponent: () => import('./paginas/ruta-form').then((m) => m.RutaForm) },
      { path: 'rutas/:id/editar', loadComponent: () => import('./paginas/ruta-form').then((m) => m.RutaForm) },
      { path: 'rutas/:id', loadComponent: () => import('./paginas/ruta-detalle').then((m) => m.RutaDetalle) },
      { path: 'gestion/:entidad', loadComponent: () => import('./paginas/gestion').then((m) => m.Gestion) },
      { path: 'territorio', loadComponent: () => import('./paginas/territorio').then((m) => m.Territorio) },
      { path: 'reportes', loadComponent: () => import('./paginas/reportes').then((m) => m.Reportes) },
      { path: 'reportes/:codigo', loadComponent: () => import('./paginas/reporte-visor').then((m) => m.ReporteVisor) },
    ],
  },
  { path: '**', redirectTo: '' },
];
