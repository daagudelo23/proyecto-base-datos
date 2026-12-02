import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Sesion } from './core/sesion';

const PERFILES: Record<string, string> = {
  visitante: 'Visitante', guia: 'Guía', comercio: 'Comercio', funcionario: 'Institución', admin: 'Administrador',
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (sesion.activa()) {
      <header class="cabecera">
        <a routerLink="/inicio" class="marca">RutasVenezuela</a>
        <nav>
          <a routerLink="/hitos" routerLinkActive="activo">Hitos</a>
          <a routerLink="/rutas" routerLinkActive="activo">Rutas</a>
          @if (esGestor()) { <a routerLink="/territorio" routerLinkActive="activo">Territorio</a> }
          @if (conReportes()) { <a routerLink="/reportes" routerLinkActive="activo">Reportes</a> }
        </nav>
        <span class="espacio"></span>
        <span class="usuario">{{ sesion.usuario()?.ident }} · {{ perfil() }}</span>
        <button type="button" class="secundario" (click)="sesion.cerrar()">Salir</button>
      </header>
    }
    <main><router-outlet /></main>
  `,
})
export class App {
  sesion = inject(Sesion);
  perfil = computed(() => PERFILES[this.sesion.usuario()?.perfil ?? ''] ?? '');
  // El guia no tiene reportes asignados en la Entrega 1
  conReportes = computed(() => this.sesion.usuario()?.perfil !== 'guia');
  // Territorio y categorias (modulo de Salome) lo administran la institucion y el administrador
  esGestor = computed(() => ['funcionario', 'admin'].includes(this.sesion.usuario()?.perfil ?? ''));
}
