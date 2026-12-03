// Pantalla CRUD generica: tabla con paginado, busqueda y orden + botones Nuevo / Editar / Eliminar + formulario.
// Se configura con una "entidad" (ver entidades.ts): columnas, campos del formulario, perfiles que pueden escribir,
// filtros y acciones por fila. Las reglas las valida la base de datos; aqui solo se muestran sus mensajes.
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AccionTabla, Columna, TablaPaginada } from './tabla-paginada';
import { Sesion } from '../core/sesion';
import { textoError } from '../core/mensajes';

export type TipoCampo = 'texto' | 'area' | 'numero' | 'fecha' | 'hora' | 'fechahora' | 'bool' | 'select' | 'multi' | 'territorio';

export interface CampoForm {
  campo: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  opciones?: string[];              // valores fijos (select)
  fuente?: string;                  // URL que devuelve [{ valor, etiqueta }]
  ayuda?: string;
  soloCrear?: boolean;              // no se puede cambiar al editar
  soloPerfiles?: string[];          // solo lo ven estos perfiles
  paso?: string;                    // paso del campo numerico
  porDefecto?: unknown;
  visibleSi?: (v: Record<string, any>) => boolean;
  territorio?: { estado: string; municipio: string; parroquia?: string };
}

export interface AccionFila {
  etiqueta: string;
  metodo: 'POST' | 'PUT' | 'DELETE';
  ruta: (fila: Record<string, any>) => string;
  perfiles?: string[];
  visible?: (fila: Record<string, any>) => boolean;
  confirmar?: string;
  peligro?: boolean;
  campos?: CampoForm[];             // si hay campos, se piden en un formulario antes de enviar
  titulo?: string;
}

export interface FiltroForm {
  param: string;
  etiqueta: string;
  fuente?: string;
  opciones?: string[];
}

export interface Entidad {
  clave: string;
  titulo: string;
  ayuda?: string;
  url: string;
  pk: string;
  columnas: Columna[];
  campos: CampoForm[];
  crear?: string[];                 // perfiles que pueden crear (vacio o ausente: nadie)
  editar?: string[];
  borrar?: string[];
  filtros?: FiltroForm[];
  acciones?: AccionFila[];
  ordenInicial?: string;
  direccion?: 'asc' | 'desc';
  detalle?: (fila: Record<string, any>) => any[];
  nombreFila?: (fila: Record<string, any>) => string;
  transformar?: (v: Record<string, any>) => Record<string, any>;
  textoNuevo?: string;
  verificador?: string;             // URL base para verificar un codigo (credenciales)
}

interface Opcion { valor: string | number; etiqueta: string }

@Component({
  selector: 'app-crud-pagina',
  imports: [FormsModule, TablaPaginada],
  template: `
    @if (entidad(); as e) {
      <div class="encabezado">
        <h1>{{ e.titulo }}</h1>
        <span class="espacio"></span>
        @if (puede(e.crear)) { <button type="button" (click)="abrirCrear()">+ {{ e.textoNuevo || 'Nuevo' }}</button> }
      </div>
      @if (e.ayuda) { <p class="suave">{{ e.ayuda }}</p> }

      @if (mensaje()) { <p class="exito">{{ mensaje() }}</p> }
      @if (errorGeneral()) { <p class="error">{{ errorGeneral() }}</p> }

      @if (e.verificador) {
        <div class="verificador tarjeta">
          <label>Verificar una credencial por su código
            <span class="fila">
              <input [(ngModel)]="codigoVerificar" placeholder="CR-..." />
              <button type="button" class="secundario" (click)="verificar()">Verificar</button>
            </span>
          </label>
          @if (resultadoVerificar()) { <p [class.exito]="resultadoVerificar()!.vigente" [class.error]="!resultadoVerificar()!.vigente">{{ resultadoVerificar()!.motivo }}
            @if (resultadoVerificar()!.objeto) { · {{ resultadoVerificar()!.objeto }} }</p> }
        </div>
      }

      @if (e.filtros?.length) {
        <div class="filtros">
          @for (f of e.filtros; track f.param) {
            <label>{{ f.etiqueta }}
              <select [ngModel]="filtrosValores()[f.param] ?? ''" (ngModelChange)="ponerFiltro(f.param, $event)">
                <option value="">Todos</option>
                @for (o of opcionesDeFiltro(f); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
              </select>
            </label>
          }
        </div>
      }

      <app-tabla-paginada [url]="e.url" [columnas]="e.columnas" [filtros]="filtrosValores()"
        [ordenInicial]="e.ordenInicial" [direccionInicial]="e.direccion ?? 'asc'" [version]="version()"
        [clicables]="!!e.detalle" (filaClick)="abrirDetalle($event)" [acciones]="acciones()" [pieTotales]="false" />

      @if (modo()) {
        <div class="fondo" (click)="cerrar()">
          <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="guardar()" autocomplete="off">
            <h2>{{ tituloModal() }}</h2>
            <div class="campos">
              @for (c of camposVisibles(); track c.campo) {
                <div class="campo" [class.ancho]="c.tipo === 'area' || c.tipo === 'multi' || c.tipo === 'territorio'">
                  @switch (c.tipo) {
                    @case ('bool') {
                      <label class="check"><input type="checkbox" [ngModelOptions]="{ standalone: true }" [ngModel]="!!valores()[c.campo]" (ngModelChange)="poner(c.campo, $event)" /> {{ c.etiqueta }}</label>
                    }
                    @case ('area') {
                      <label>{{ c.etiqueta }}{{ c.requerido ? ' *' : '' }}
                        <textarea rows="3" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[c.campo] ?? ''" (ngModelChange)="poner(c.campo, $event)"></textarea></label>
                    }
                    @case ('select') {
                      <label>{{ c.etiqueta }}{{ c.requerido ? ' *' : '' }}
                        <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[c.campo] ?? ''" (ngModelChange)="poner(c.campo, $event)">
                          <option value="">— elegir —</option>
                          @if (c.fuente) { @for (o of opcionesDe(c.fuente); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> } }
                          @else { @for (o of c.opciones ?? []; track o) { <option [value]="o">{{ o }}</option> } }
                        </select></label>
                    }
                    @case ('multi') {
                      <fieldset>
                        <legend>{{ c.etiqueta }}{{ c.requerido ? ' *' : '' }}</legend>
                        <div class="lista-multi">
                          @for (o of opcionesDe(c.fuente!); track o.valor) {
                            <label class="check"><input type="checkbox" [checked]="estaMarcado(c.campo, o.valor)" (change)="marcar(c.campo, o.valor, $any($event.target).checked)" /> {{ o.etiqueta }}</label>
                          }
                        </div>
                      </fieldset>
                    }
                    @case ('territorio') {
                      <fieldset>
                        <legend>{{ c.etiqueta }}{{ c.requerido ? ' *' : '' }}</legend>
                        <div class="terr">
                          <label>Estado
                            <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[c.territorio!.estado] ?? ''" (ngModelChange)="elegirEstado(c, $event)">
                              <option value="">— elegir —</option>
                              @for (o of opcionesDe('/api/opciones/estados'); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
                            </select></label>
                          <label>Municipio
                            <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[c.territorio!.municipio] ?? ''" (ngModelChange)="elegirMunicipio(c, $event)">
                              <option value="">— elegir —</option>
                              @for (o of municipios()[c.territorio!.estado] ?? []; track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
                            </select></label>
                          @if (c.territorio!.parroquia) {
                            <label>Parroquia
                              <select [ngModelOptions]="{ standalone: true }" [ngModel]="valores()[c.territorio!.parroquia!] ?? ''" (ngModelChange)="poner(c.territorio!.parroquia!, $event)">
                                <option value="">— elegir —</option>
                                @for (o of parroquias()[c.territorio!.estado] ?? []; track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
                              </select></label>
                          }
                        </div>
                      </fieldset>
                    }
                    @default {
                      <label>{{ c.etiqueta }}{{ c.requerido ? ' *' : '' }}
                        <input [type]="tipoInput(c)" [attr.step]="c.paso ?? (c.tipo === 'numero' ? 'any' : null)" [ngModelOptions]="{ standalone: true }"
                          [ngModel]="valores()[c.campo] ?? ''" (ngModelChange)="poner(c.campo, $event)" /></label>
                    }
                  }
                  @if (c.ayuda) { <small class="suave">{{ c.ayuda }}</small> }
                </div>
              }
            </div>
            @if (errorForm()) { <p class="error">{{ errorForm() }}</p> }
            <div class="botones">
              <button type="button" class="secundario" (click)="cerrar()">Cancelar</button>
              <button type="submit" [disabled]="enviando()">{{ enviando() ? 'Guardando...' : 'Guardar' }}</button>
            </div>
          </form>
        </div>
      }
    }
  `,
  styles: `
    .encabezado { display: flex; align-items: center; gap: 1rem; }
    .espacio { flex: 1; }
    .exito { color: #14532d; background: #d7f3df; padding: .5rem .8rem; border-radius: 8px; }
    .error { color: var(--rojo); }
    .verificador { margin-bottom: .75rem; }
    .verificador .fila { display: flex; gap: .5rem; }
    .verificador input { flex: 1; }
    .fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .55); display: grid; place-items: start center; padding: 2rem 1rem; overflow: auto; z-index: 20; }
    .modal { background: var(--fondo-tarjeta); border-radius: 14px; padding: 1.25rem 1.5rem; width: min(46rem, 100%); }
    .modal h2 { margin-top: 0; }
    .campos { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: .75rem 1rem; }
    .campo.ancho { grid-column: 1 / -1; }
    .campo label { display: flex; flex-direction: column; gap: .2rem; }
    .campo textarea { font: inherit; padding: .45rem .6rem; border: 1px solid var(--borde); border-radius: 8px; }
    label.check { flex-direction: row; align-items: center; gap: .4rem; color: var(--texto); }
    fieldset { border: 1px solid var(--borde); border-radius: 10px; padding: .5rem .8rem .8rem; }
    legend { font-size: .85rem; color: var(--texto-suave); padding: 0 .3rem; }
    .lista-multi { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .2rem .8rem; max-height: 12rem; overflow: auto; }
    .terr { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: .6rem; }
    .botones { display: flex; justify-content: flex-end; gap: .6rem; margin-top: 1rem; }
  `,
})
export class CrudPagina {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sesion = inject(Sesion);

  entidad = input.required<Entidad>();

  version = signal(0);
  mensaje = signal('');
  errorGeneral = signal('');
  filtrosValores = signal<Record<string, string>>({});

  // formulario
  modo = signal<'crear' | 'editar' | 'accion' | null>(null);
  valores = signal<Record<string, any>>({});
  errorForm = signal('');
  enviando = signal(false);
  private idEdicion: string | number | null = null;
  private accionActual: AccionFila | null = null;
  private filaAccion: Record<string, any> | null = null;

  // listas de opciones (cache por URL) y territorio dependiente
  private cache = signal<Record<string, Opcion[]>>({});
  private opcionesFiltro = signal<Record<string, Opcion[]>>({});
  municipios = signal<Record<string, Opcion[]>>({});
  parroquias = signal<Record<string, Opcion[]>>({});

  codigoVerificar = '';
  resultadoVerificar = signal<{ vigente: boolean; motivo: string; objeto?: string } | null>(null);

  perfil = computed(() => this.sesion.usuario()?.perfil ?? '');

  camposActivos = computed<CampoForm[]>(() => {
    const e = this.entidad();
    if (this.modo() === 'accion') return this.accionActual?.campos ?? [];
    return e.campos.filter((c) => !(this.modo() === 'editar' && c.soloCrear));
  });
  camposVisibles = computed(() =>
    this.camposActivos().filter((c) => (!c.soloPerfiles || c.soloPerfiles.includes(this.perfil())) && (!c.visibleSi || c.visibleSi(this.valores()))));

  tituloModal = computed(() => {
    const m = this.modo();
    if (m === 'crear') return `Nuevo: ${this.entidad().titulo}`;
    if (m === 'editar') return `Editar: ${this.entidad().titulo}`;
    return this.accionActual?.titulo ?? this.accionActual?.etiqueta ?? '';
  });

  acciones = computed<AccionTabla[]>(() => {
    const e = this.entidad();
    const lista: AccionTabla[] = [];
    if (e.detalle) lista.push({ etiqueta: 'Ver', ejecutar: (f) => this.abrirDetalle(f) });
    if (this.puede(e.editar)) lista.push({ etiqueta: 'Editar', ejecutar: (f) => this.abrirEditar(f) });
    for (const a of e.acciones ?? []) {
      if (a.perfiles && !a.perfiles.includes(this.perfil())) continue;
      lista.push({ etiqueta: a.etiqueta, peligro: a.peligro, visible: a.visible, ejecutar: (f) => this.ejecutarAccion(a, f) });
    }
    if (this.puede(e.borrar)) lista.push({ etiqueta: 'Eliminar', peligro: true, ejecutar: (f) => this.eliminar(f) });
    return lista;
  });

  constructor() {
    // Cuando cambia la entidad (otra pantalla) se reinician los filtros y mensajes
    effect(() => {
      const e = this.entidad();
      this.filtrosValores.set({});
      this.mensaje.set('');
      this.errorGeneral.set('');
      this.modo.set(null);
      for (const f of e.filtros ?? []) if (f.fuente) this.cargarFiltro(f);
    }, { allowSignalWrites: true });
  }

  puede(perfiles?: string[]) { return !!perfiles && perfiles.includes(this.perfil()); }

  // ---- filtros
  private cargarFiltro(f: FiltroForm) {
    this.http.get<Opcion[]>(f.fuente!).subscribe((r) => this.opcionesFiltro.update((o) => ({ ...o, [f.param]: r })));
  }
  opcionesDeFiltro(f: FiltroForm): Opcion[] {
    return f.opciones ? f.opciones.map((o) => ({ valor: o, etiqueta: o })) : this.opcionesFiltro()[f.param] ?? [];
  }
  ponerFiltro(param: string, valor: string) { this.filtrosValores.update((v) => ({ ...v, [param]: valor })); }

  // ---- opciones de los menus del formulario
  opcionesDe(url: string): Opcion[] {
    const c = this.cache()[url];
    if (!c) this.pedir(url);
    return c ?? [];
  }
  private pendientes = new Set<string>();
  private pedir(url: string) {
    if (this.pendientes.has(url)) return;
    this.pendientes.add(url);
    this.http.get<Opcion[]>(url).subscribe({
      next: (r) => this.cache.update((c) => ({ ...c, [url]: r })),
      error: () => this.pendientes.delete(url),
    });
  }
  private refrescarOpciones() { this.cache.set({}); this.pendientes.clear(); }

  // ---- territorio (estado -> municipio -> parroquia)
  elegirEstado(c: CampoForm, valor: string) {
    const t = c.territorio!;
    this.valores.update((v) => ({ ...v, [t.estado]: valor, [t.municipio]: '', ...(t.parroquia ? { [t.parroquia]: '' } : {}) }));
    this.cargarMunicipios(t.estado, valor);
  }
  elegirMunicipio(c: CampoForm, valor: string) {
    const t = c.territorio!;
    this.valores.update((v) => ({ ...v, [t.municipio]: valor, ...(t.parroquia ? { [t.parroquia]: '' } : {}) }));
    if (t.parroquia) this.cargarParroquias(t.estado, this.valores()[t.estado], valor);
  }
  private cargarMunicipios(clave: string, idEstado: string | number) {
    if (!idEstado) { this.municipios.update((m) => ({ ...m, [clave]: [] })); return; }
    this.http.get<Opcion[]>(`/api/opciones/municipios?id_estado=${idEstado}`).subscribe((r) => this.municipios.update((m) => ({ ...m, [clave]: r })));
  }
  private cargarParroquias(clave: string, idEstado: string | number, municipio: string) {
    if (!idEstado || !municipio) { this.parroquias.update((m) => ({ ...m, [clave]: [] })); return; }
    this.http.get<Opcion[]>(`/api/opciones/parroquias?id_estado=${idEstado}&municipio=${encodeURIComponent(municipio)}`)
      .subscribe((r) => this.parroquias.update((m) => ({ ...m, [clave]: r })));
  }
  private cargarTerritorios(valores: Record<string, any>) {
    for (const c of this.camposActivos()) {
      if (c.tipo !== 'territorio') continue;
      const t = c.territorio!;
      this.cargarMunicipios(t.estado, valores[t.estado]);
      if (t.parroquia) this.cargarParroquias(t.estado, valores[t.estado], valores[t.municipio]);
    }
  }

  // ---- campos del formulario
  tipoInput(c: CampoForm): string {
    return ({ numero: 'number', fecha: 'date', hora: 'time', fechahora: 'datetime-local' } as Record<string, string>)[c.tipo] ?? 'text';
  }
  poner(campo: string, valor: unknown) { this.valores.update((v) => ({ ...v, [campo]: valor })); }
  estaMarcado(campo: string, valor: string | number) {
    return ((this.valores()[campo] as unknown[]) ?? []).map(String).includes(String(valor));
  }
  marcar(campo: string, valor: string | number, marcado: boolean) {
    const actual = ((this.valores()[campo] as (string | number)[]) ?? []).map(String);
    const sin = actual.filter((x) => x !== String(valor));
    this.poner(campo, marcado ? [...sin, String(valor)] : sin);
  }

  // ---- abrir y cerrar el formulario
  abrirCrear() {
    this.mensaje.set(''); this.errorGeneral.set(''); this.errorForm.set('');
    this.refrescarOpciones();
    const iniciales: Record<string, any> = {};
    for (const c of this.entidad().campos) {
      if (c.porDefecto !== undefined) iniciales[c.campo] = c.porDefecto;
      else if (c.tipo === 'bool') iniciales[c.campo] = false;
      else if (c.tipo === 'multi') iniciales[c.campo] = [];
    }
    this.valores.set(iniciales);
    this.idEdicion = null;
    this.modo.set('crear');
  }

  abrirEditar(fila: Record<string, any>) {
    const e = this.entidad();
    this.mensaje.set(''); this.errorGeneral.set(''); this.errorForm.set('');
    this.refrescarOpciones();
    this.http.get<Record<string, any>>(`${e.url}/${encodeURIComponent(fila[e.pk])}/edicion`).subscribe({
      next: (d) => {
        const v: Record<string, any> = {};
        for (const [k, x] of Object.entries(d)) {
          if (typeof x === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(x)) v[k] = x.slice(0, 16).replace(' ', 'T');
          else v[k] = x;
        }
        for (const c of e.campos) if (c.tipo === 'multi' && v[c.campo]) v[c.campo] = (v[c.campo] as unknown[]).map(String);
        this.valores.set(v);
        this.idEdicion = fila[e.pk];
        this.modo.set('editar');
        this.cargarTerritorios(v);
      },
      error: (er) => this.errorGeneral.set(textoError(er)),
    });
  }

  abrirDetalle(fila: Record<string, unknown>) {
    const e = this.entidad();
    if (e.detalle) this.router.navigate(e.detalle(fila));
  }

  cerrar() { this.modo.set(null); this.errorForm.set(''); }

  // ---- guardar
  private armarCuerpo(): Record<string, any> | null {
    const v = this.valores();
    const cuerpo: Record<string, any> = {};
    for (const c of this.camposVisibles()) {
      const campos = c.tipo === 'territorio'
        ? [c.territorio!.estado, c.territorio!.municipio, ...(c.territorio!.parroquia ? [c.territorio!.parroquia] : [])]
        : [c.campo];
      for (const nombre of campos) {
        const x = v[nombre];
        if (c.requerido) {
          const vacio = x === undefined || x === null || x === '' || (Array.isArray(x) && x.length === 0);
          if (vacio && c.tipo !== 'bool') { this.errorForm.set(`Falta el dato: ${c.etiqueta}.`); return null; }
        }
        if (c.tipo === 'multi') cuerpo[nombre] = ((x as unknown[]) ?? []).map((y) => (/^-?\d+$/.test(String(y)) ? Number(y) : y));
        else if (c.tipo === 'bool') cuerpo[nombre] = !!x;
        else if (x !== undefined) cuerpo[nombre] = x === '' ? null : x;
      }
    }
    return this.entidad().transformar ? this.entidad().transformar!({ ...v, ...cuerpo }) : cuerpo;
  }

  guardar() {
    const cuerpo = this.armarCuerpo();
    if (!cuerpo) return;
    const e = this.entidad();
    this.enviando.set(true);
    this.errorForm.set('');
    const modo = this.modo();
    let peticion;
    if (modo === 'crear') peticion = this.http.post<{ mensaje?: string }>(e.url, cuerpo);
    else if (modo === 'editar') peticion = this.http.put<{ mensaje?: string }>(`${e.url}/${encodeURIComponent(String(this.idEdicion))}`, cuerpo);
    else {
      const a = this.accionActual!;
      peticion = this.http.request<{ mensaje?: string }>(a.metodo, a.ruta(this.filaAccion!), { body: cuerpo });
    }
    peticion.subscribe({
      next: (r) => { this.enviando.set(false); this.modo.set(null); this.mensaje.set(r.mensaje || 'Listo.'); this.version.update((n) => n + 1); },
      error: (er) => { this.enviando.set(false); this.errorForm.set(textoError(er)); },
    });
  }

  // ---- eliminar y acciones por fila
  eliminar(fila: Record<string, any>) {
    const e = this.entidad();
    const nombre = e.nombreFila ? e.nombreFila(fila) : `#${fila[e.pk]}`;
    if (!window.confirm(`¿Eliminar ${nombre}? Esta acción no se puede deshacer.`)) return;
    this.mensaje.set(''); this.errorGeneral.set('');
    this.http.delete<{ mensaje?: string }>(`${e.url}/${encodeURIComponent(fila[e.pk])}`).subscribe({
      next: (r) => { this.mensaje.set(r.mensaje || 'Eliminado.'); this.version.update((n) => n + 1); },
      error: (er) => this.errorGeneral.set(textoError(er)),
    });
  }

  ejecutarAccion(a: AccionFila, fila: Record<string, any>) {
    this.mensaje.set(''); this.errorGeneral.set(''); this.errorForm.set('');
    if (a.campos?.length) {
      this.accionActual = a;
      this.filaAccion = fila;
      this.valores.set({});
      this.modo.set('accion');
      return;
    }
    if (a.confirmar && !window.confirm(a.confirmar)) return;
    this.http.request<{ mensaje?: string }>(a.metodo, a.ruta(fila), { body: {} }).subscribe({
      next: (r) => { this.mensaje.set(r.mensaje || 'Listo.'); this.version.update((n) => n + 1); },
      error: (er) => this.errorGeneral.set(textoError(er)),
    });
  }

  verificar() {
    const base = this.entidad().verificador;
    if (!base || !this.codigoVerificar.trim()) return;
    this.http.get<{ vigente: boolean; motivo: string; objeto?: string }>(`${base}/${encodeURIComponent(this.codigoVerificar.trim())}`).subscribe({
      next: (r) => this.resultadoVerificar.set(r),
      error: (er) => this.errorGeneral.set(textoError(er)),
    });
  }
}
