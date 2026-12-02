import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatear, textoError } from '../core/mensajes';

@Component({
  selector: 'app-hito-detalle',
  imports: [RouterLink],
  template: `
    <p><a routerLink="/hitos">← Volver a hitos</a></p>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (h(); as h) {
      <h1>{{ h.nombre }} <span class="etiqueta">{{ h.estado_operativo }}</span></h1>
      <div class="tarjeta">
        <dl class="dato">
          <dt>Ubicación</dt><dd>{{ h.nombre_parroquia }}, {{ h.nombre_municipio }}, {{ h.nombre_estado }}</dd>
          <dt>Coordenadas</dt><dd>{{ h.latitud }}, {{ h.longitud }} · {{ h.elevacion }} m s. n. m.</dd>
          <dt>Categorías</dt><dd>{{ h.categorias }}</dd>
          <dt>Acceso</dt>
          <dd>@if (h.libre_acceso) { Libre } @else { Horario: {{ h.hora_apertura?.slice(0, 5) }} a {{ h.hora_cierre?.slice(0, 5) }} }</dd>
          <dt>Calificación</dt>
          <dd>@if (h.n_evaluaciones > 0) { {{ f(h.calificacion_promedio, 'decimal') }} / 5 ({{ h.n_evaluaciones }} evaluaciones) } @else { Sin evaluaciones }</dd>
        </dl>
      </div>

      <h2>Rutas que lo incluyen</h2>
      @if (h.rutas.length) {
        <table class="tabla-simple">
          <thead><tr><th>Ruta</th><th>Tipo</th><th>Duración</th><th>Dificultad</th></tr></thead>
          <tbody>
            @for (r of h.rutas; track r.id_ruta) {
              <tr><td><a [routerLink]="['/rutas', r.id_ruta]">{{ r.nombre_ruta }}</a></td><td>{{ r.tipo_ruta }}</td>
                  <td>{{ r.duracion_min }} min</td><td>{{ r.nivel_dificultad }}</td></tr>
            }
          </tbody>
        </table>
      } @else { <p class="suave">Todavía no está en ninguna ruta.</p> }

      <h2>Incidencias activas</h2>
      @for (i of h.incidencias; track i.num_reporte) {
        <div class="tarjeta"><strong>{{ i.tipo_incidencia }}</strong> ({{ i.nivel }}) — {{ i.narrativa }}
          <span class="suave"> · resolución estimada {{ f(i.fecha_estimada_resolucion, 'fecha') }}</span></div>
      } @empty { <p class="suave">Sin incidencias activas.</p> }

      <h2>Actividades culturales</h2>
      @for (a of h.actividades; track a.nombre) {
        <div class="tarjeta"><strong>{{ a.nombre }}</strong> — {{ a.descripcion }}
          <div class="suave">{{ f(a.fecha_hora_inicio, 'fechahora') }} a {{ f(a.fecha_hora_fin, 'fechahora') }}</div></div>
      } @empty { <p class="suave">Sin actividades programadas.</p> }

      <h2>Realidad aumentada</h2>
      @for (a of h.anclajes; track a.id_anclaje) {
        <div class="tarjeta">{{ a.nombre_arch }} <span class="suave">({{ a.tipo_formato }}) · radio de activación {{ a.radio_activacion_m }} m · escala {{ a.escala }}</span></div>
      } @empty { <p class="suave">Este hito no tiene recursos 3D.</p> }
    }
  `,
  styles: `.tarjeta { margin-bottom: .6rem; }`,
})
export class HitoDetalle {
  private http = inject(HttpClient);
  h = signal<any>(null);
  error = signal('');
  f = formatear;

  constructor() {
    inject(ActivatedRoute).paramMap.subscribe((p) => {
      this.http.get(`/api/hitos/${p.get('id')}`).subscribe({
        next: (r) => { this.h.set(r); this.error.set(''); },
        error: (e) => { this.h.set(null); this.error.set(textoError(e)); },
      });
    });
  }
}
