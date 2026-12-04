// Visor generico de reportes: arma el formulario de parametros, la cabecera, la tabla y los botones
// [PDF] y [Excel] a partir de la definicion que entrega la API (backend/src/reportes.definiciones.js).
// Todo reporte lleva cabecera (REP-0X: titulo, fecha de emision, filtros aplicados) y pie (numero de pagina,
// nota de calculo y botones [PDF] [Excel]).  Ajustes de cabecera, pie y TOTAL GENERAL: Salome Alburjas.
import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Columna, RespuestaTabla, TablaPaginada } from '../compartido/tabla-paginada';
import { formatear, textoError } from '../core/mensajes';

interface Param { nombre: string; etiqueta: string; tipo: string; opciones?: string[]; porDefecto?: string | number }
interface DefReporte {
  codigo: string; titulo: string; descripcion: string; params: Param[]; columnas: Columna[];
  totales: { campo: string; fn?: string; expr?: string; unidad?: string }[]; orden: string; ordenDesc: boolean; nota?: string;
}

@Component({
  selector: 'app-reporte-visor',
  imports: [FormsModule, RouterLink, TablaPaginada],
  template: `
    <p class="no-imprimir"><a routerLink="/reportes">← Reportes</a></p>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (rep(); as r) {
      <div class="encabezado">
        <h1>{{ r.codigo.toUpperCase() }}: {{ r.titulo }}</h1>
        <p class="suave">Fecha de emisión: {{ emision() }}</p>
        <p class="suave">Filtros aplicados: {{ textoFiltros() }}</p>
      </div>

      <form class="filtros no-imprimir" (ngSubmit)="generar()">
        @for (p of r.params; track p.nombre) {
          <label>{{ p.etiqueta }}
            @switch (p.tipo) {
              @case ('fecha') { <input type="date" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)" /> }
              @case ('entero') { <input type="number" min="0" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)" /> }
              @case ('texto') { <input type="text" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)" /> }
              @case ('estado') {
                <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)">
                  <option value="">Todos</option>
                  @for (e of estados(); track e.id_estado) { <option [value]="e.id_estado">{{ e.nombre_estado }}</option> }
                </select>
              }
              @case ('categoria') {
                <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)">
                  <option value="">Todas</option>
                  @for (c of categorias(); track c.id_cat) { <option [value]="c.id_cat">{{ c.nombre }}</option> }
                </select>
              }
              @default {
                <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[p.nombre]" (ngModelChange)="poner(p.nombre, $event)">
                  <option value="">Todos</option>
                  @for (o of p.opciones; track o) { <option [value]="o">{{ o }}</option> }
                </select>
              }
            }
          </label>
        }
        <button type="submit">Generar</button>
      </form>

      <div class="no-imprimir">
        <app-tabla-paginada [url]="'/api/reportes/' + r.codigo" [columnas]="r.columnas" [filtros]="aplicados()"
          [ordenInicial]="r.orden" [direccionInicial]="r.ordenDesc ? 'desc' : 'asc'" [buscable]="false"
          [etiquetaTotales]="etiquetaTotal()" (cargado)="alCargar($event)" />
      </div>

      @if (r.nota) { <p class="suave nota">{{ r.nota }}</p> }

      <!-- Pie: el numero de pagina esta en el paginado de la tabla (en el PDF sale en cada hoja) y aqui los botones -->
      <div class="acciones no-imprimir">
        <button type="button" class="secundario" (click)="imprimir()" [disabled]="trabajando()">PDF</button>
        <button type="button" class="secundario" (click)="excel()" [disabled]="trabajando()">Excel</button>
        <span class="suave">{{ trabajando() ? 'Preparando...' : '' }}</span>
      </div>


      <!-- Version completa para imprimir o guardar como PDF (todas las filas) -->
      @if (todas(); as t) {
        <table class="tabla-simple solo-imprimir">
          <thead><tr>@for (c of r.columnas; track c.campo) { <th>{{ c.titulo }}</th> }</tr></thead>
          <tbody>
            @for (fila of t.rows; track $index) {
              <tr>@for (c of r.columnas; track c.campo) { <td>{{ f(fila[c.campo], c.tipo) }}</td> }</tr>
            }
          </tbody>
          @if (r.totales.length) {
            <tfoot><tr>@for (c of r.columnas; track c.campo; let i = $index) {
              <td><strong>@if (i === 0) { {{ etiquetaTotal() }} } @else if (t.totales && t.totales[c.campo] != null) { {{ f(t.totales[c.campo], c.tipo) }} }</strong></td>
            }</tr></tfoot>
          }
        </table>
        @if (r.nota) { <p class="solo-imprimir nota">{{ r.nota }}</p> }
      }
    }
  `,
  styles: `
    .encabezado h1 { margin-bottom: .1rem; }
    .encabezado p { margin: .1rem 0; }
    .acciones { display: flex; gap: .6rem; align-items: center; margin: .25rem 0 .75rem; }
    .nota { font-size: .85rem; margin: .5rem 0; }
    .solo-imprimir { display: none; }
    @media print { .solo-imprimir { display: table; } p.solo-imprimir { display: block; } }
    @page { @bottom-center { content: 'Página ' counter(page) ' de ' counter(pages); } }
  `,
})
export class ReporteVisor {
  private http = inject(HttpClient);

  rep = signal<DefReporte | null>(null);
  error = signal('');
  estados = signal<{ id_estado: number; nombre_estado: string }[]>([]);
  categorias = signal<{ id_cat: number; nombre: string }[]>([]);
  valores = signal<Record<string, string>>({});
  aplicados = signal<Record<string, string>>({});
  ultima = signal<RespuestaTabla | null>(null);
  todas = signal<RespuestaTabla | null>(null);
  trabajando = signal(false);
  emision = signal(new Date().toLocaleString('es-VE'));
  f = formatear;

  textoFiltros = computed(() => {
    const filtros = (this.ultima()?.['filtros'] as { etiqueta: string; valor: unknown }[] | undefined) ?? [];
    return filtros.length ? filtros.map((x) => `${x.etiqueta}: ${this.nombreFiltro(x.etiqueta, x.valor)}`).join(' · ') : 'ninguno';
  });

  // Texto de la fila de totales: "TOTAL GENERAL" y, si el reporte cuenta filas, su cantidad (ej. "TOTAL GENERAL · 38 hitos")
  etiquetaTotal = computed(() => {
    const r = this.rep();
    const t = r?.totales.find((x) => x.campo === r.columnas[0]?.campo);
    const valor = t ? this.ultima()?.totales?.[t.campo] : undefined;
    return valor !== undefined && valor !== null ? `TOTAL GENERAL · ${valor} ${t?.unidad ?? ''}`.trim() : 'TOTAL GENERAL';
  });

  constructor() {
    inject(ActivatedRoute).paramMap.subscribe((p) => this.cargarDefinicion(p.get('codigo') ?? ''));
  }

  private cargarDefinicion(codigo: string) {
    this.http.get<DefReporte[]>('/api/reportes').subscribe({
      next: (lista) => {
        const r = lista.find((x) => x.codigo === codigo);
        if (!r) { this.error.set('No tienes acceso a ese reporte o no existe.'); return; }
        const iniciales: Record<string, string> = {};
        for (const p of r.params) iniciales[p.nombre] = p.porDefecto !== undefined ? String(p.porDefecto) : '';
        this.valores.set(iniciales);
        this.aplicados.set({ ...iniciales });
        this.rep.set(r);
        if (r.params.some((p) => p.tipo === 'estado')) this.http.get<any[]>('/api/catalogos/estados').subscribe((x) => this.estados.set(x));
        if (r.params.some((p) => p.tipo === 'categoria')) this.http.get<any[]>('/api/catalogos/categorias').subscribe((x) => this.categorias.set(x));
      },
      error: (e) => this.error.set(textoError(e)),
    });
  }

  private nombreFiltro(etiqueta: string, valor: unknown): string {
    const p = this.rep()?.params.find((x) => x.etiqueta === etiqueta);
    if (p?.tipo === 'estado') return this.estados().find((e) => e.id_estado === Number(valor))?.nombre_estado ?? String(valor);
    if (p?.tipo === 'categoria') return this.categorias().find((c) => c.id_cat === Number(valor))?.nombre ?? String(valor);
    return String(valor);
  }

  poner(nombre: string, valor: string) { this.valores.update((v) => ({ ...v, [nombre]: valor })); }
  generar() { this.aplicados.set({ ...this.valores() }); this.todas.set(null); this.emision.set(new Date().toLocaleString('es-VE')); }
  alCargar(r: RespuestaTabla) { this.ultima.set(r); }

  private parametrosCompletos(): HttpParams {
    let p = new HttpParams().set('export', '1');
    for (const [k, v] of Object.entries(this.aplicados())) if (v !== '') p = p.set(k, v);
    return p;
  }

  // [PDF]: trae todas las filas y abre el dialogo de impresion (alli se elige "Guardar como PDF")
  imprimir() {
    const r = this.rep(); if (!r) return;
    this.trabajando.set(true);
    this.http.get<RespuestaTabla>(`/api/reportes/${r.codigo}`, { params: this.parametrosCompletos() }).subscribe({
      next: (t) => { this.todas.set(t); this.trabajando.set(false); setTimeout(() => window.print(), 150); },
      error: (e) => { this.error.set(textoError(e)); this.trabajando.set(false); },
    });
  }

  // [Excel]: descarga un CSV (separado por punto y coma, con acentos) que Excel abre directamente
  excel() {
    const r = this.rep(); if (!r) return;
    this.trabajando.set(true);
    this.http.get<RespuestaTabla>(`/api/reportes/${r.codigo}`, { params: this.parametrosCompletos() }).subscribe({
      next: (t) => {
        const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lineas = [r.columnas.map((c) => esc(c.titulo)).join(';')];
        for (const fila of t.rows) lineas.push(r.columnas.map((c) => esc(fila[c.campo])).join(';'));
        if (r.totales.length && t.totales) {
          lineas.push(r.columnas.map((c, i) => esc(i === 0 ? this.etiquetaTotal() : (c.campo === r.columnas[0].campo ? '' : t.totales?.[c.campo] ?? ''))).join(';'));
        }
        const blob = new Blob(['﻿' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${r.codigo}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
        this.trabajando.set(false);
      },
      error: (e) => { this.error.set(textoError(e)); this.trabajando.set(false); },
    });
  }
}
