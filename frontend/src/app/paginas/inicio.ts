import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sesion } from '../core/sesion';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  template: `
    <h1>Bienvenido a RutasVenezuela</h1>
    <p class="suave">Explora los hitos turísticos, culturales y naturales del país y planifica tus recorridos.</p>
    <div class="rejilla">
      <a class="tarjeta enlace" routerLink="/hitos">
        <h2>Hitos</h2>
        <p>Busca atractivos por estado, categoría o nombre y consulta su ficha, horarios y rutas.</p>
      </a>
      <a class="tarjeta enlace" routerLink="/rutas">
        <h2>Rutas</h2>
        <p>Recorridos con itinerario, tiempos de llegada, paradas, servicios y semáforo de seguridad.</p>
      </a>
      @if (conReportes()) {
        <a class="tarjeta enlace" routerLink="/reportes">
          <h2>Reportes</h2>
          <p>Reportes estratégicos para tu perfil, exportables a PDF y Excel.</p>
        </a>
      }
    </div>
  `,
  styles: `
    .enlace { text-decoration: none; color: inherit; display: block; }
    .enlace:hover { border-color: var(--primario); box-shadow: 0 2px 10px rgba(11, 92, 171, .15); }
    .enlace h2 { margin-top: 0; color: var(--primario); }
    .enlace p { margin: 0; color: var(--texto-suave); }
  `,
})
export class Inicio {
  private sesion = inject(Sesion);
  conReportes = computed(() => this.sesion.usuario()?.perfil !== 'guia');
}
