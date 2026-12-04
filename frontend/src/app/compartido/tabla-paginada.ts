// Tabla reutilizable con PAGINADO, BUSQUEDA y ORDEN por columnas (requisito de la profesora).
// Se usa en todas las pantallas de listado: solo hay que indicar la URL de la API y las columnas.
//
//   <app-tabla-paginada url="/api/hitos" [columnas]="columnas" [filtros]="{ id_estado: 10 }"
//                       (filaClick)="abrir($event)" />
import { Component, effect, inject, input, output, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { formatear, textoError } from '../core/mensajes';

export interface Columna {
  campo: string;
  titulo: string;
  tipo?: 'texto' | 'numero' | 'decimal' | 'moneda' | 'porcentaje' | 'fecha' | 'fechahora' | 'booleano' | 'estado';
  ordenable?: boolean; // por defecto, si
}

// Boton que aparece al final de cada fila (por ejemplo: Editar, Eliminar, Canjear)
export interface AccionTabla {
  etiqueta: string;
  peligro?: boolean; // se muestra en rojo
  visible?: (fila: Record<string, unknown>) => boolean;
  ejecutar: (fila: Record<string, unknown>) => void;
}

export interface RespuestaTabla {
  total: number;
  page: number;
  size: number;
  rows: Record<string, unknown>[];
  totales?: Record<string, unknown>;
  [clave: string]: unknown;
}

@Component({
  selector: 'app-tabla-paginada',
  imports: [FormsModule],
  template: `
    <div class="barra">
      @if (buscable()) {
        <input class="buscar" type="search" placeholder="Buscar..." [ngModel]="texto()" (ngModelChange)="buscar($event)" />
      }
      <span class="espacio"></span>
      <label>Filas por página
        <select [ngModel]="size()" (ngModelChange)="cambiarTamano($event)">
          @for (n of [5, 10, 25, 50]; track n) { <option [ngValue]="n">{{ n }}</option> }
        </select>
      </label>
    </div>

    @if (error()) { <p class="error">{{ error() }}</p> }

    <div class="contenedor" [class.cargando]="cargando()">
      <table>
        <thead>
          <tr>
            @for (c of columnas(); track c.campo) {
              <th [class.ordenable]="c.ordenable !== false" (click)="ordenar(c)">
                {{ c.titulo }}
                @if (orden() === c.campo) { <span class="flecha">{{ direccion() === 'asc' ? '▲' : '▼' }}</span> }
              </th>
            }
            @if (acciones().length) { <th>Acciones</th> }
          </tr>
        </thead>
        <tbody>
          @for (fila of filas(); track $index) {
            <tr [class.clic]="clicables()" (click)="filaClick.emit(fila)">
              @for (c of columnas(); track c.campo) {
                <td [class]="clase(c, fila[c.campo])">
                  @if (c.tipo === 'estado') { <span class="etiqueta" [class]="'e-' + clave(fila[c.campo])">{{ fila[c.campo] }}</span> }
                  @else { {{ formato(fila[c.campo], c.tipo) }} }
                </td>
              }
              @if (acciones().length) {
                <td class="acciones" (click)="$event.stopPropagation()">
                  @for (a of acciones(); track a.etiqueta) {
                    @if (!a.visible || a.visible(fila)) {
                      <button type="button" class="mini" [class.peligro]="a.peligro" (click)="a.ejecutar(fila)">{{ a.etiqueta }}</button>
                    }
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr><td [attr.colspan]="columnas().length + (acciones().length ? 1 : 0)" class="vacio">{{ cargando() ? 'Cargando...' : 'No hay resultados.' }}</td></tr>
          }
        </tbody>
        @if (totales() && pieTotales()) {
          <tfoot>
            <tr>
              @for (c of columnas(); track c.campo; let i = $index) {
                <td [class]="clase(c, null)">
                  @if (i === 0) { <strong>{{ etiquetaTotales() }}</strong> }
                  @else if (totales()![c.campo] !== undefined && totales()![c.campo] !== null) { <strong>{{ formato(totales()![c.campo], c.tipo) }}</strong> }
                </td>
              }
              @if (acciones().length) { <td></td> }
            </tr>
          </tfoot>
        }
      </table>
    </div>

    <div class="pie">
      <span>{{ desde() }}–{{ hasta() }} de {{ total() }}</span>
      <span class="espacio"></span>
      <button type="button" (click)="irA(1)" [disabled]="pagina() === 1">«</button>
      <button type="button" (click)="irA(pagina() - 1)" [disabled]="pagina() === 1">‹</button>
      <span>Página {{ pagina() }} de {{ paginas() }}</span>
      <button type="button" (click)="irA(pagina() + 1)" [disabled]="pagina() >= paginas()">›</button>
      <button type="button" (click)="irA(paginas())" [disabled]="pagina() >= paginas()">»</button>
    </div>
  `,
  styles: `
    .barra, .pie { display: flex; align-items: center; gap: .75rem; padding: .5rem 0; flex-wrap: wrap; }
    .espacio { flex: 1; }
    .buscar { padding: .45rem .7rem; border: 1px solid var(--borde); border-radius: 8px; min-width: 16rem; }
    select { padding: .3rem; border: 1px solid var(--borde); border-radius: 6px; }
    .contenedor { overflow-x: auto; border: 1px solid var(--borde); border-radius: 10px; background: var(--fondo-tarjeta); }
    .contenedor.cargando { opacity: .55; }
    table { width: 100%; border-collapse: collapse; font-size: .92rem; }
    th, td { padding: .55rem .8rem; text-align: left; border-bottom: 1px solid var(--borde); }
    th { background: var(--fondo-cabecera); white-space: nowrap; user-select: none; }
    th.ordenable { cursor: pointer; }
    th.ordenable:hover { background: var(--fondo-hover); }
    .flecha { font-size: .7rem; margin-left: .25rem; }
    tbody tr.clic { cursor: pointer; }
    tbody tr.clic:hover { background: var(--fondo-hover); }
    tfoot td { background: var(--fondo-cabecera); }
    td.der { text-align: right; font-variant-numeric: tabular-nums; }
    .vacio { text-align: center; color: var(--texto-suave); padding: 1.5rem; }
    .error { color: var(--rojo); }
    .pie button { border: 1px solid var(--borde); background: var(--fondo-tarjeta); border-radius: 6px; padding: .3rem .65rem; cursor: pointer; }
    .pie button:disabled { opacity: .4; cursor: default; }
    td.acciones { white-space: nowrap; }
    .mini { padding: .2rem .55rem; font-size: .8rem; margin-right: .25rem; border: 1px solid var(--primario); background: transparent; color: var(--primario); border-radius: 6px; cursor: pointer; }
    .mini:hover { background: var(--fondo-hover); }
    .mini.peligro { border-color: var(--rojo); color: var(--rojo); }
    .etiqueta { padding: .15rem .55rem; border-radius: 999px; font-size: .8rem; background: #e6e8ee; white-space: nowrap; }
    .e-disponible, .e-activa, .e-activo, .e-total, .e-resuelto { background: #d7f3df; color: #14532d; }
    .e-en-restauracion, .e-en-mantenimiento, .e-parcial, .e-medio, .e-preliminar { background: #fdecc4; color: #7a4a00; }
    .e-clausurado-temporalmente, .e-fuera-de-servicio, .e-critico, .e-ninguna, .e-cerrado-permanentemente { background: #fbd5d5; color: #7f1d1d; }
    .e-bajo, .e-emitido, .e-canjeado { background: #dbeafe; color: #1e3a8a; }
    .e-excelente { background: #d7f3df; color: #14532d; }
    .e-regular { background: #fdecc4; color: #7a4a00; }
    .e-deficiente { background: #fbd5d5; color: #7f1d1d; }
    .e-cancelado, .e-vencido { background: #e5e7eb; color: #374151; }
  `,
})
export class TablaPaginada {
  private http = inject(HttpClient);

  url = input.required<string>();
  columnas = input.required<Columna[]>();
  filtros = input<Record<string, unknown>>({});
  buscable = input(true);
  ordenInicial = input<string | undefined>(undefined);
  direccionInicial = input<'asc' | 'desc'>('asc');
  pieTotales = input(true);
  etiquetaTotales = input('Totales'); // texto de la primera celda de la fila de totales
  clicables = input(false); // true: las filas se ven clicables (para abrir un detalle)
  acciones = input<AccionTabla[]>([]);
  version = input(0); // cambiar este numero hace que la tabla vuelva a cargar (despues de crear, editar o eliminar)

  filaClick = output<Record<string, unknown>>();
  cargado = output<RespuestaTabla>();

  filas = signal<Record<string, unknown>[]>([]);
  totales = signal<Record<string, unknown> | undefined>(undefined);
  total = signal(0);
  pagina = signal(1);
  size = signal(10);
  texto = signal('');
  orden = signal<string | undefined>(undefined);
  direccion = signal<'asc' | 'desc'>('asc');
  cargando = signal(false);
  error = signal('');
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // Orden inicial (solo la primera vez)
    effect(() => {
      const o = this.ordenInicial();
      if (o && !this.orden()) { this.orden.set(o); this.direccion.set(this.direccionInicial()); }
    }, { allowSignalWrites: true });
    // Recarga cuando cambian la URL o los filtros (vuelve a la pagina 1)
    effect(() => {
      this.url(); this.filtros(); this.version();
      this.pagina.set(1);
      this.cargar();
    }, { allowSignalWrites: true });
  }

  paginas() { return Math.max(1, Math.ceil(this.total() / this.size())); }
  desde() { return this.total() === 0 ? 0 : (this.pagina() - 1) * this.size() + 1; }
  hasta() { return Math.min(this.total(), this.pagina() * this.size()); }
  formato(v: unknown, tipo?: string) { return formatear(v, tipo); }
  clase(c: Columna, _v: unknown) { return ['numero', 'decimal', 'moneda', 'porcentaje'].includes(c.tipo ?? '') ? 'der' : ''; }
  clave(v: unknown) {
    return String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '-');
  }

  buscar(valor: string) {
    this.texto.set(valor);
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => { this.pagina.set(1); this.cargar(); }, 300);
  }
  ordenar(c: Columna) {
    if (c.ordenable === false) return;
    if (this.orden() === c.campo) this.direccion.set(this.direccion() === 'asc' ? 'desc' : 'asc');
    else { this.orden.set(c.campo); this.direccion.set('asc'); }
    this.pagina.set(1);
    this.cargar();
  }
  irA(p: number) { this.pagina.set(Math.min(Math.max(1, p), this.paginas())); this.cargar(); }
  cambiarTamano(n: number) { this.size.set(Number(n)); this.pagina.set(1); this.cargar(); }

  // Parametros que se envian a la API (los filtros vacios se omiten)
  parametros(): HttpParams {
    let p = new HttpParams().set('page', this.pagina()).set('size', this.size());
    if (this.texto()) p = p.set('q', this.texto());
    if (this.orden()) p = p.set('sort', this.orden()!).set('dir', this.direccion());
    for (const [k, v] of Object.entries(this.filtros())) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    return p;
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.http.get<RespuestaTabla>(this.url(), { params: this.parametros() }).subscribe({
      next: (r) => {
        this.filas.set(r.rows);
        this.total.set(r.total);
        this.totales.set(r.totales);
        if (!this.orden() && typeof r['sort'] === 'string') { this.orden.set(r['sort']); this.direccion.set(r['dir'] === 'desc' ? 'desc' : 'asc'); }
        this.cargando.set(false);
        this.cargado.emit(r);
      },
      error: (e) => { this.error.set(textoError(e)); this.filas.set([]); this.total.set(0); this.cargando.set(false); },
    });
  }
}
