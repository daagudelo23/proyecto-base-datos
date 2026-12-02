import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { textoError } from '../core/mensajes';

@Component({
  selector: 'app-reportes',
  imports: [RouterLink],
  template: `
    <h1>Reportes</h1>
    <p class="suave">Reportes estratégicos disponibles para tu perfil. Cada uno se puede exportar a PDF y a Excel.</p>
    @if (error()) { <p class="error">{{ error() }}</p> }
    <div class="rejilla">
      @for (r of reportes(); track r.codigo) {
        <a class="tarjeta enlace" [routerLink]="['/reportes', r.codigo]">
          <span class="suave">{{ r.codigo.toUpperCase() }}</span>
          <h2>{{ r.titulo }}</h2>
          <p>{{ r.descripcion }}</p>
        </a>
      } @empty { @if (!error()) { <p class="suave">No tienes reportes asignados.</p> } }
    </div>
  `,
  styles: `
    .enlace { text-decoration: none; color: inherit; display: block; }
    .enlace:hover { border-color: var(--primario); box-shadow: 0 2px 10px rgba(11, 92, 171, .15); }
    .enlace h2 { margin: .15rem 0 .4rem; color: var(--primario); font-size: 1.05rem; }
    .enlace p { margin: 0; color: var(--texto-suave); }
  `,
})
export class Reportes {
  reportes = signal<{ codigo: string; titulo: string; descripcion: string }[]>([]);
  error = signal('');

  constructor() {
    inject(HttpClient).get<{ codigo: string; titulo: string; descripcion: string }[]>('/api/reportes').subscribe({
      next: (r) => this.reportes.set(r),
      error: (e) => this.error.set(textoError(e)),
    });
  }
}
