// MODULO DE SALOME: Territorio y Categorias (pantalla).   (Autor: Salome Alburjas)
// Listados con paginado, busqueda y orden. Institucion y Admin ven ademas los botones Nuevo, Editar y Borrar
// (categorias y estados) y la seccion "Resumen de conservacion por estado".
// Las reglas las valida la base de datos: aqui solo se muestra el mensaje que devuelve.
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AccionTabla, Columna, TablaPaginada } from '../compartido/tabla-paginada';
import { Sesion } from '../core/sesion';
import { formatear, textoError } from '../core/mensajes';

type Pestana = 'estados' | 'categorias' | 'resumen';

interface FilaResumen {
  id_estado: number; estado: string; total_hitos: number; disponibles: number; en_restauracion: number;
  clausurados_temporalmente: number; cerrados_permanentemente: number; porcentaje_disponible: number;
}

@Component({
  selector: 'app-territorio',
  imports: [FormsModule, TablaPaginada],
  template: `
    <div class="encabezado">
      <h1>Territorio y categorías</h1>
      <span class="espacio"></span>
      @if (puedeEscribir() && pestana() !== 'resumen') { <button type="button" (click)="abrirCrear()">+ Nuevo</button> }
    </div>
    <div class="pestanas">
      <button type="button" [class.secundario]="pestana() !== 'estados'" (click)="cambiar('estados')">Estados</button>
      <button type="button" [class.secundario]="pestana() !== 'categorias'" (click)="cambiar('categorias')">Categorías</button>
      @if (puedeEscribir()) {
        <button type="button" [class.secundario]="pestana() !== 'resumen'" (click)="cambiar('resumen')">Resumen de conservación por estado</button>
      }
    </div>

    @if (mensaje()) { <p class="exito">{{ mensaje() }}</p> }
    @if (errorGeneral()) { <p class="error">{{ errorGeneral() }}</p> }

    @switch (pestana()) {
      @case ('estados') {
        <app-tabla-paginada url="/api/territorio/estados" [columnas]="colEstados" ordenInicial="nombre_estado"
          [pieTotales]="false" [version]="version()" [acciones]="acciones()" />
      }
      @case ('categorias') {
        <app-tabla-paginada url="/api/territorio/categorias" [columnas]="colCategorias" ordenInicial="nombre"
          [pieTotales]="false" [version]="version()" [acciones]="acciones()" />
      }
      @default {
        <h2>Resumen de conservación por estado</h2>
        <p class="suave">Una fila por estado federal (incluidos los que aún no tienen hitos), según el estado operativo de sus hitos.</p>
        <div class="filtros">
          <label>Estado
            <select [ngModel]="estadoResumen()" (ngModelChange)="elegirEstadoResumen($event)">
              <option value="">Todos</option>
              @for (e of estados(); track e.id_estado) { <option [value]="e.id_estado">{{ e.nombre_estado }}</option> }
            </select>
          </label>
        </div>
        @if (errorResumen()) { <p class="error">{{ errorResumen() }}</p> }
        <div class="contenedor">
          <table>
            <thead>
              <tr>
                <th>Estado</th><th class="der">Total de hitos</th><th class="der">Disponibles</th>
                <th class="der">En restauración</th><th class="der">Clausurados temporalmente</th>
                <th class="der">Cerrados permanentemente</th><th class="der">% disponible</th>
              </tr>
            </thead>
            <tbody>
              @for (f of resumen(); track f.id_estado) {
                <tr>
                  <td>{{ f.estado }}</td>
                  <td class="der">{{ f.total_hitos }}</td><td class="der">{{ f.disponibles }}</td>
                  <td class="der">{{ f.en_restauracion }}</td><td class="der">{{ f.clausurados_temporalmente }}</td>
                  <td class="der">{{ f.cerrados_permanentemente }}</td><td class="der">{{ pct(f.porcentaje_disponible) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="7" class="vacio">{{ cargandoResumen() ? 'Cargando...' : 'No hay resultados.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        <p class="suave">{{ resumen().length }} estados.</p>
      }
    }

    @if (modo()) {
      <div class="fondo" (click)="cerrar()">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="guardar()" autocomplete="off">
          <h2>{{ tituloModal() }}</h2>
          <div class="campos">
            @if (pestana() === 'categorias') {
              <div class="campo ancho">
                <label>Nombre de la categoría *
                  <input name="nombre" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()['nombre'] ?? ''" (ngModelChange)="poner('nombre', $event)" /></label>
              </div>
            } @else {
              <div class="campo ancho">
                <label>Nombre del estado *
                  <input name="nombre_estado" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()['nombre_estado'] ?? ''" (ngModelChange)="poner('nombre_estado', $event)" /></label>
              </div>
              @if (modo() === 'crear') {
                <div class="campo ancho">
                  <label>Primer municipio *
                    <input name="nombre_municipio" [ngModelOptions]="{ standalone: true }" [ngModel]="valores()['nombre_municipio'] ?? ''" (ngModelChange)="poner('nombre_municipio', $event)" /></label>
                  <small class="suave">Todo estado debe tener al menos un municipio (regla RR-01: la base de datos la revisa al guardar).</small>
                </div>
              }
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
  `,
  styles: `
    .encabezado { display: flex; align-items: center; gap: 1rem; }
    .espacio { flex: 1; }
    .pestanas { display: flex; gap: .5rem; margin-bottom: .75rem; flex-wrap: wrap; }
    .exito { color: #14532d; background: #d7f3df; padding: .5rem .8rem; border-radius: 8px; }
    .error { color: var(--rojo); }
    .contenedor { overflow-x: auto; border: 1px solid var(--borde); border-radius: 10px; background: var(--fondo-tarjeta); }
    table { width: 100%; border-collapse: collapse; font-size: .92rem; }
    th, td { padding: .55rem .8rem; text-align: left; border-bottom: 1px solid var(--borde); }
    th { background: var(--fondo-cabecera); white-space: nowrap; }
    td.der, th.der { text-align: right; font-variant-numeric: tabular-nums; }
    .vacio { text-align: center; color: var(--texto-suave); padding: 1.5rem; }
    .fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .55); display: grid; place-items: start center; padding: 2rem 1rem; overflow: auto; z-index: 20; }
    .modal { background: var(--fondo-tarjeta); border-radius: 14px; padding: 1.25rem 1.5rem; width: min(32rem, 100%); }
    .modal h2 { margin-top: 0; }
    .campos { display: grid; gap: .75rem 1rem; }
    .campo label { display: flex; flex-direction: column; gap: .2rem; }
    .botones { display: flex; justify-content: flex-end; gap: .6rem; margin-top: 1rem; }
  `,
})
export class Territorio {
  private http = inject(HttpClient);
  private sesion = inject(Sesion);

  pestana = signal<Pestana>('estados');
  version = signal(0);
  mensaje = signal('');
  errorGeneral = signal('');

  // Solo Institucion (funcionario) y Admin escriben y ven el resumen; la API lo vuelve a comprobar.
  puedeEscribir = computed(() => ['funcionario', 'admin'].includes(this.sesion.usuario()?.perfil ?? ''));

  // formulario (modal)
  modo = signal<'crear' | 'editar' | null>(null);
  valores = signal<Record<string, string | undefined>>({});
  errorForm = signal('');
  enviando = signal(false);
  private idEdicion: number | null = null;

  // resumen de conservacion
  resumen = signal<FilaResumen[]>([]);
  estados = signal<{ id_estado: number; nombre_estado: string }[]>([]);
  estadoResumen = signal('');
  errorResumen = signal('');
  cargandoResumen = signal(false);

  colEstados: Columna[] = [
    { campo: 'nombre_estado', titulo: 'Estado' },
    { campo: 'municipios', titulo: 'Municipios', tipo: 'numero' },
    { campo: 'parroquias', titulo: 'Parroquias', tipo: 'numero' },
    { campo: 'hitos', titulo: 'Hitos', tipo: 'numero' },
  ];
  colCategorias: Columna[] = [
    { campo: 'nombre', titulo: 'Categoría' },
    { campo: 'hitos', titulo: 'Hitos', tipo: 'numero' },
    { campo: 'rutas', titulo: 'Rutas', tipo: 'numero' },
  ];

  acciones = computed<AccionTabla[]>(() => this.puedeEscribir() ? [
    { etiqueta: 'Editar', ejecutar: (f) => this.abrirEditar(f) },
    { etiqueta: 'Borrar', peligro: true, ejecutar: (f) => this.borrar(f) },
  ] : []);

  tituloModal = computed(() => {
    const cat = this.pestana() === 'categorias';
    return (this.modo() === 'crear' ? 'Nueva ' : 'Editar ') + (cat ? 'categoría' : 'estado');
  });

  constructor() {
    // El resumen se recarga al entrar a su pestana y despues de cada cambio
    effect(() => {
      this.version();
      if (this.pestana() === 'resumen' && this.puedeEscribir()) untracked(() => this.cargarResumen());
    }, { allowSignalWrites: true });
  }

  pct(v: number) { return formatear(v, 'porcentaje'); }

  cambiar(p: Pestana) {
    this.pestana.set(p);
    this.mensaje.set(''); this.errorGeneral.set('');
    if (p === 'resumen' && !this.estados().length) {
      this.http.get<{ id_estado: number; nombre_estado: string }[]>('/api/catalogos/estados').subscribe((x) => this.estados.set(x));
    }
  }

  private cargarResumen() {
    this.cargandoResumen.set(true);
    this.errorResumen.set('');
    let params = new HttpParams();
    if (this.estadoResumen()) params = params.set('id_estado', this.estadoResumen());
    this.http.get<{ rows: FilaResumen[] }>('/api/territorio/resumen-conservacion', { params }).subscribe({
      next: (r) => { this.resumen.set(r.rows); this.cargandoResumen.set(false); },
      error: (e) => { this.errorResumen.set(textoError(e)); this.resumen.set([]); this.cargandoResumen.set(false); },
    });
  }
  elegirEstadoResumen(valor: string) { this.estadoResumen.set(valor); this.cargarResumen(); }

  // ---- formulario
  poner(campo: string, valor: string) { this.valores.update((v) => ({ ...v, [campo]: valor })); }

  abrirCrear() {
    this.mensaje.set(''); this.errorGeneral.set(''); this.errorForm.set('');
    this.valores.set({});
    this.idEdicion = null;
    this.modo.set('crear');
  }

  abrirEditar(fila: Record<string, unknown>) {
    this.mensaje.set(''); this.errorGeneral.set(''); this.errorForm.set('');
    if (this.pestana() === 'categorias') {
      this.idEdicion = Number(fila['id_cat']);
      this.valores.set({ nombre: String(fila['nombre'] ?? '') });
    } else {
      this.idEdicion = Number(fila['id_estado']);
      this.valores.set({ nombre_estado: String(fila['nombre_estado'] ?? '') });
    }
    this.modo.set('editar');
  }

  cerrar() { this.modo.set(null); this.errorForm.set(''); }

  private base() { return this.pestana() === 'categorias' ? '/api/territorio/categorias' : '/api/territorio/estados'; }

  guardar() {
    const v = this.valores();
    const cuerpo = this.pestana() === 'categorias'
      ? { nombre: v['nombre'] }
      : this.modo() === 'crear'
        ? { nombre_estado: v['nombre_estado'], nombre_municipio: v['nombre_municipio'] }
        : { nombre_estado: v['nombre_estado'] };
    this.enviando.set(true);
    this.errorForm.set('');
    const peticion = this.modo() === 'crear'
      ? this.http.post(this.base(), cuerpo)
      : this.http.put(`${this.base()}/${this.idEdicion}`, cuerpo);
    peticion.subscribe({
      next: () => {
        this.enviando.set(false);
        this.mensaje.set(this.modo() === 'crear' ? 'Guardado.' : 'Cambios guardados.');
        this.modo.set(null);
        this.version.update((n) => n + 1);
      },
      error: (e) => { this.enviando.set(false); this.errorForm.set(textoError(e)); },
    });
  }

  borrar(fila: Record<string, unknown>) {
    const cat = this.pestana() === 'categorias';
    const nombre = String(cat ? fila['nombre'] : fila['nombre_estado']);
    if (!window.confirm(`¿Eliminar ${cat ? 'la categoría' : 'el estado'} ${nombre}? Esta acción no se puede deshacer.`)) return;
    this.mensaje.set(''); this.errorGeneral.set('');
    this.http.delete(`${this.base()}/${fila[cat ? 'id_cat' : 'id_estado']}`).subscribe({
      next: () => { this.mensaje.set('Eliminado.'); this.version.update((n) => n + 1); },
      error: (e) => this.errorGeneral.set(textoError(e)),
    });
  }
}
