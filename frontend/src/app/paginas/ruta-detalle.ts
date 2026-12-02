import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatear, textoError } from '../core/mensajes';

@Component({
  selector: 'app-ruta-detalle',
  imports: [RouterLink],
  template: `
    <p><a routerLink="/rutas">← Volver a rutas</a></p>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (r(); as r) {
      <h1>{{ r.nombre_ruta }} <span class="etiqueta" [class]="'e-' + r.semaforo">semáforo {{ r.semaforo }}</span></h1>
      <div class="tarjeta">
        <p class="suave">{{ r.narracion }}</p>
        <dl class="dato">
          <dt>Recorrido</dt><dd>{{ r.estado_origen }} / {{ r.nombre_municipio_origen }} → {{ r.estado_destino }} / {{ r.nombre_municipio_destino }}</dd>
          <dt>Tipo</dt><dd>{{ r.tipo_ruta === 'fija' ? 'Fija (curada por un guía)' : 'Dinámica (creada por un visitante)' }}</dd>
          <dt>Duración</dt><dd>{{ r.duracion_min }} min · inicio sugerido {{ r.horario_inicio?.slice(0, 5) }}</dd>
          <dt>Dificultad</dt><dd>{{ r.nivel_dificultad }}</dd>
          <dt>Categorías</dt><dd>{{ r.categorias }}</dd>
          <dt>Movilidad reducida</dt><dd>{{ r.apta_movilidad_reducida ? 'Apta' : 'No apta (hay escalinatas, desniveles o paradas sin adecuación)' }}</dd>
          <dt>Calificación</dt>
          <dd>@if (r.n_evaluaciones > 0) { {{ f(r.calificacion_promedio, 'decimal') }} / 5 · seguridad {{ f(r.seguridad_promedio, 'decimal') }} / 5 ({{ r.n_evaluaciones }} evaluaciones) } @else { Sin evaluaciones }</dd>
        </dl>
      </div>

      <h2>Itinerario y tiempos (a pie)</h2>
      <table class="tabla-simple">
        <thead><tr><th>#</th><th>Tipo</th><th>Lugar</th><th>Tramo (m)</th><th>Acumulado (m)</th><th>Minutos desde el inicio</th></tr></thead>
        <tbody>
          @for (i of r.itinerario; track i.nro_orden) {
            <tr><td>{{ i.nro_orden }}</td><td>{{ i.tipo_item }}</td><td>{{ i.nombre }}</td>
                <td>{{ f(i.tramo_m, 'decimal') }}</td><td>{{ f(i.acumulado_m, 'decimal') }}</td><td>{{ f(i.minutos_acumulados, 'decimal') }}</td></tr>
          }
        </tbody>
      </table>

      <h2>Paradas de transporte</h2>
      @if (r.paradas.length) {
        <table class="tabla-simple">
          <thead><tr><th>Parada</th><th>Modalidad</th><th>Tarifa</th><th>Adecuación</th><th>Vía</th><th>Disponible como transbordo</th></tr></thead>
          <tbody>
            @for (p of r.paradas; track p.cod_parada) {
              <tr><td>{{ p.nombre_descrip }}</td><td>{{ p.modalidad }}</td><td>{{ f(p.tarifa, 'moneda') }}</td><td>{{ p.nivel_adecuacion }}</td>
                  <td>{{ p.via_condicion }} @if (!p.via_operativa) { <span class="etiqueta e-rojo">con problemas</span> }</td>
                  <td>{{ p.disponible_transbordo ? 'Sí' : 'No' }}</td></tr>
            }
          </tbody>
        </table>
      } @else { <p class="suave">Esta ruta no tiene paradas de transporte.</p> }

      <h2>Servicios a lo largo de la ruta</h2>
      @if (r.servicios.length) {
        <table class="tabla-simple">
          <thead><tr><th>Servicio</th><th>Tipo</th><th>Comercio</th><th>Precio</th><th>Llegada (min)</th></tr></thead>
          <tbody>
            @for (s of r.servicios; track s.id_servicio) {
              <tr><td>{{ s.descripcion }}</td><td>{{ s.tipologia }}</td><td>{{ s.comercio }}</td><td>{{ f(s.precio, 'moneda') }}</td><td>{{ f(s.minutos_desde_inicio, 'decimal') }}</td></tr>
            }
          </tbody>
        </table>
      } @else { <p class="suave">Sin servicios registrados.</p> }

      <h2>Experiencias promocionales vigentes</h2>
      @for (x of r.experiencias; track x.id_experiencia) {
        <div class="tarjeta"><strong>{{ x.titulo }}</strong> — {{ x.descripcion }}
          <div class="suave">{{ x.comercio }} · {{ f(x.precio_total, 'moneda') }} · {{ x.descuento }}% de descuento · hasta {{ f(x.fecha_vencimiento, 'fecha') }}
            @if (x.cod_promocional) { · código <code>{{ x.cod_promocional }}</code> }</div></div>
      } @empty { <p class="suave">No hay experiencias vigentes para esta ruta.</p> }

      <h2>Valoraciones</h2>
      @for (v of r.valoraciones; track $index) {
        <div class="tarjeta"><strong>{{ v.autor }}</strong>: {{ v.calificacion }}/5, seguridad {{ v.indice_seguridad }}/5 — {{ v.opinion }}
          <span class="suave"> · {{ f(v.fecha_emision, 'fecha') }}</span></div>
      } @empty { <p class="suave">Todavía no hay valoraciones.</p> }
    }
  `,
  styles: `.tarjeta { margin-bottom: .6rem; } code { background: var(--fondo-cabecera); padding: .05rem .35rem; border-radius: 4px; }`,
})
export class RutaDetalle {
  private http = inject(HttpClient);
  r = signal<any>(null);
  error = signal('');
  f = formatear;

  constructor() {
    inject(ActivatedRoute).paramMap.subscribe((p) => {
      this.http.get(`/api/rutas/${p.get('id')}`).subscribe({
        next: (x) => { this.r.set(x); this.error.set(''); },
        error: (e) => { this.r.set(null); this.error.set(textoError(e)); },
      });
    });
  }
}
