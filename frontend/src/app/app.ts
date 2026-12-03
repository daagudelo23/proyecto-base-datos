import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Sesion } from './core/sesion';
import { NAV } from './compartido/entidades';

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
          @for (n of menu(); track n.ruta) {
            <a [routerLink]="n.ruta" routerLinkActive="activo">{{ n.etiqueta }}</a>
          }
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
  // El menu muestra solo lo que el perfil puede usar (la base de datos igualmente aplica sus permisos)
  menu = computed(() => NAV.filter((n) => n.perfiles.includes(this.sesion.usuario()?.perfil ?? '')));
}
