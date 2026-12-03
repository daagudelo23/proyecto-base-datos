// Constructor de rutas (crear y editar): datos de la ruta + itinerario ordenado de hitos y paradas.
//   Visitante   -> su ruta dinamica          Guia -> su ruta fija
//   Institucion / administrador -> rutas fijas (eligen el guia)
// Las reglas (al menos un elemento, categoria y via; modalidad preferida; paradas con via cerrada...) las valida la base de datos.
import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Sesion } from '../core/sesion';
import { textoError } from '../core/mensajes';

interface Opcion { valor: string | number; etiqueta: string }
interface Item { tipo: 'hito' | 'parada'; ref: string }

@Component({
  selector: 'app-ruta-form',
  imports: [FormsModule, RouterLink],
  template: `
    <p><a routerLink="/rutas">← Volver a rutas</a></p>
    <h1>{{ id ? 'Editar ruta' : 'Nueva ruta' }} <span class="etiqueta">{{ tipoRuta() === 'dinamica' ? 'dinámica' : 'fija' }}</span></h1>
    @if (error()) { <p class="error">{{ error() }}</p> }

    <form class="tarjeta" (ngSubmit)="guardar()" autocomplete="off">
      <div class="rejilla-form">
        <label class="ancho">Nombre de la ruta *
          <input name="nombre" [ngModelOptions]="{ standalone: true }" [ngModel]="v()['nombre_ruta'] ?? ''" (ngModelChange)="poner('nombre_ruta', $event)" /></label>

        <fieldset class="ancho">
          <legend>Origen *</legend>
          <div class="terr">
            <label>Estado
              <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['id_estado_origen'] ?? ''" (ngModelChange)="elegirEstado('origen', $event)">
                <option value="">— elegir —</option>
                @for (o of estados(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
              </select></label>
            <label>Municipio
              <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['nombre_municipio_origen'] ?? ''" (ngModelChange)="poner('nombre_municipio_origen', $event)">
                <option value="">— elegir —</option>
                @for (o of munOrigen(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
              </select></label>
          </div>
        </fieldset>
        <fieldset class="ancho">
          <legend>Destino *</legend>
          <div class="terr">
            <label>Estado
              <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['id_estado_destino'] ?? ''" (ngModelChange)="elegirEstado('destino', $event)">
                <option value="">— elegir —</option>
                @for (o of estados(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
              </select></label>
            <label>Municipio
              <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['nombre_municipio_destino'] ?? ''" (ngModelChange)="poner('nombre_municipio_destino', $event)">
                <option value="">— elegir —</option>
                @for (o of munDestino(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
              </select></label>
          </div>
        </fieldset>

        <label>Duración estimada (min) *
          <input type="number" min="1" [ngModelOptions]="{ standalone: true }" [ngModel]="v()['duracion_min'] ?? ''" (ngModelChange)="poner('duracion_min', $event)" /></label>
        <label>Dificultad *
          <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['nivel_dificultad'] ?? ''" (ngModelChange)="poner('nivel_dificultad', $event)">
            @for (n of ['fácil', 'moderado', 'difícil']; track n) { <option [value]="n">{{ n }}</option> }
          </select></label>
        <label>Mejor horario de inicio *
          <input type="time" [ngModelOptions]="{ standalone: true }" [ngModel]="v()['horario_inicio'] ?? ''" (ngModelChange)="poner('horario_inicio', $event)" /></label>
        @if (esInstitucion()) {
          <label>Guía que cura la ruta *
            <select [ngModelOptions]="{ standalone: true }" [ngModel]="v()['id_guia'] ?? ''" (ngModelChange)="poner('id_guia', $event)">
              <option value="">— elegir —</option>
              @for (o of guias(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
            </select></label>
        }
        <label class="ancho">Narración (historia y curiosidades)
          <textarea rows="3" [ngModelOptions]="{ standalone: true }" [ngModel]="v()['narracion'] ?? ''" (ngModelChange)="poner('narracion', $event)"></textarea></label>

        <fieldset class="ancho">
          <legend>Categorías * (al menos una)</legend>
          <div class="lista-multi">
            @for (o of categoriasOp(); track o.valor) {
              <label class="check"><input type="checkbox" [checked]="categorias().includes('' + o.valor)" (change)="marcar(categorias, '' + o.valor, $any($event.target).checked)" /> {{ o.etiqueta }}</label>
            }
          </div>
        </fieldset>

        @if (tipoRuta() === 'dinamica') {
          <fieldset class="ancho">
            <legend>Modalidades de desplazamiento preferidas * (al menos una)</legend>
            <div class="lista-multi">
              @for (o of modalidadesOp(); track o.valor) {
                <label class="check"><input type="checkbox" [checked]="modalidades().includes('' + o.valor)" (change)="marcar(modalidades, '' + o.valor, $any($event.target).checked)" /> {{ o.etiqueta }}</label>
              }
            </div>
          </fieldset>
        }
      </div>

      <h2>Itinerario</h2>
      <p class="suave">Agrega hitos y paradas en el orden en que se recorren. Entre cada par de elementos la ruta usa la vía que elijas.</p>
      <div class="agregar">
        <label>Tipo
          <select [ngModelOptions]="{ standalone: true }" [ngModel]="nuevoTipo()" (ngModelChange)="nuevoTipo.set($event); nuevoRef.set('')">
            <option value="hito">Hito</option><option value="parada">Parada de transporte</option>
          </select></label>
        <label class="crece">Elemento
          <select [ngModelOptions]="{ standalone: true }" [ngModel]="nuevoRef()" (ngModelChange)="nuevoRef.set($event)">
            <option value="">— elegir —</option>
            @for (o of (nuevoTipo() === 'hito' ? hitos() : paradas()); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
          </select></label>
        <button type="button" (click)="agregar()">Agregar</button>
      </div>

      @if (items().length) {
        <table class="tabla-simple">
          <thead><tr><th>#</th><th>Tipo</th><th>Elemento</th><th></th></tr></thead>
          <tbody>
            @for (it of items(); track $index; let i = $index) {
              <tr>
                <td>{{ i + 1 }}</td><td>{{ it.tipo }}</td><td>{{ nombreItem(it) }}</td>
                <td class="acc">
                  <button type="button" class="mini" [disabled]="i === 0" (click)="mover(i, -1)">↑</button>
                  <button type="button" class="mini" [disabled]="i === items().length - 1" (click)="mover(i, 1)">↓</button>
                  <button type="button" class="mini peligro" (click)="quitar(i)">Quitar</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      } @else { <p class="suave">Todavía no hay elementos.</p> }

      <label class="via">Vía de los tramos *
        <select [ngModelOptions]="{ standalone: true }" [ngModel]="idViaDefecto()" (ngModelChange)="idViaDefecto.set($event); itemsCambiados = true">
          <option value="">— elegir —</option>
          @for (o of vias(); track o.valor) { <option [value]="o.valor">{{ o.etiqueta }}</option> }
        </select></label>

      <div class="botones">
        <a routerLink="/rutas"><button type="button" class="secundario">Cancelar</button></a>
        <button type="submit" [disabled]="enviando()">{{ enviando() ? 'Guardando...' : 'Guardar ruta' }}</button>
      </div>
    </form>
  `,
  styles: `
    .rejilla-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: .8rem 1rem; }
    .ancho { grid-column: 1 / -1; }
    textarea { font: inherit; padding: .45rem .6rem; border: 1px solid var(--borde); border-radius: 8px; }
    fieldset { border: 1px solid var(--borde); border-radius: 10px; padding: .5rem .8rem .8rem; }
    legend { font-size: .85rem; color: var(--texto-suave); padding: 0 .3rem; }
    .terr { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: .6rem; }
    .lista-multi { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: .2rem .8rem; }
    label.check { flex-direction: row; align-items: center; gap: .4rem; color: var(--texto); }
    .agregar { display: flex; gap: .6rem; align-items: flex-end; flex-wrap: wrap; margin-bottom: .6rem; }
    .agregar .crece { flex: 1; min-width: 14rem; }
    .via { margin-top: .8rem; max-width: 30rem; }
    .acc { white-space: nowrap; }
    .mini { padding: .15rem .5rem; font-size: .8rem; margin-right: .25rem; }
    .mini.peligro { background: transparent; color: var(--rojo); border: 1px solid var(--rojo); }
    .botones { display: flex; justify-content: flex-end; gap: .6rem; margin-top: 1rem; }
  `,
})
export class RutaForm {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sesion = inject(Sesion);

  id: number | null = null;
  itemsCambiados = false;
  private tipoCargado: 'fija' | 'dinamica' | null = null;

  error = signal('');
  enviando = signal(false);
  v = signal<Record<string, any>>({ nivel_dificultad: 'fácil', duracion_min: 60, horario_inicio: '09:00' });
  categorias = signal<string[]>([]);
  modalidades = signal<string[]>([]);
  items = signal<Item[]>([]);
  nuevoTipo = signal<'hito' | 'parada'>('hito');
  nuevoRef = signal('');
  idViaDefecto = signal('');

  estados = signal<Opcion[]>([]);
  munOrigen = signal<Opcion[]>([]);
  munDestino = signal<Opcion[]>([]);
  categoriasOp = signal<Opcion[]>([]);
  modalidadesOp = signal<Opcion[]>([]);
  hitos = signal<Opcion[]>([]);
  paradas = signal<Opcion[]>([]);
  vias = signal<Opcion[]>([]);
  guias = signal<Opcion[]>([]);

  perfil = computed(() => this.sesion.usuario()?.perfil ?? '');
  esInstitucion = computed(() => ['funcionario', 'admin'].includes(this.perfil()));
  tipoRuta = computed<'fija' | 'dinamica'>(() => (this.perfil() === 'visitante' ? 'dinamica' : this.tipoCargado ?? 'fija'));

  constructor() {
    const get = (u: string, s: (r: Opcion[]) => void) => this.http.get<Opcion[]>(u).subscribe((r) => s(r));
    get('/api/opciones/estados', (r) => this.estados.set(r));
    get('/api/opciones/categorias', (r) => this.categoriasOp.set(r));
    get('/api/opciones/modalidades', (r) => this.modalidadesOp.set(r));
    get('/api/opciones/hitos', (r) => this.hitos.set(r));
    get('/api/opciones/paradas', (r) => this.paradas.set(r));
    get('/api/opciones/vias', (r) => this.vias.set(r));
    get('/api/opciones/guias', (r) => this.guias.set(r));

    const idRuta = inject(ActivatedRoute).snapshot.paramMap.get('id');
    if (idRuta) {
      this.id = Number(idRuta);
      this.http.get<Record<string, any>>(`/api/rutas/${idRuta}/edicion`).subscribe({
        next: (d) => {
          this.tipoCargado = d['tipo'];
          this.v.set({ ...d, horario_inicio: String(d['horario_inicio'] ?? '').slice(0, 5) });
          this.categorias.set((d['categorias'] as number[]).map(String));
          this.modalidades.set((d['modalidades'] as number[]).map(String));
          this.items.set((d['items'] as Item[]).map((i) => ({ tipo: i.tipo, ref: String(i.ref) })));
          this.idViaDefecto.set(String((d['vias'] as number[])[0] ?? ''));
          this.cargarMunicipios('origen', d['id_estado_origen']);
          this.cargarMunicipios('destino', d['id_estado_destino']);
        },
        error: (e) => this.error.set(textoError(e)),
      });
    }
  }

  poner(campo: string, valor: unknown) { this.v.update((x) => ({ ...x, [campo]: valor })); }

  private cargarMunicipios(donde: 'origen' | 'destino', idEstado: unknown) {
    const destino = donde === 'origen' ? this.munOrigen : this.munDestino;
    if (!idEstado) { destino.set([]); return; }
    this.http.get<Opcion[]>(`/api/opciones/municipios?id_estado=${idEstado}`).subscribe((r) => destino.set(r));
  }
  elegirEstado(donde: 'origen' | 'destino', valor: string) {
    this.v.update((x) => ({ ...x, [`id_estado_${donde}`]: valor, [`nombre_municipio_${donde}`]: '' }));
    this.cargarMunicipios(donde, valor);
  }

  marcar(senal: ReturnType<typeof signal<string[]>>, valor: string, marcado: boolean) {
    const sin = senal().filter((x) => x !== valor);
    senal.set(marcado ? [...sin, valor] : sin);
  }

  // ---- itinerario
  nombreItem(it: Item): string {
    const lista = it.tipo === 'hito' ? this.hitos() : this.paradas();
    return lista.find((o) => String(o.valor) === it.ref)?.etiqueta ?? it.ref;
  }
  agregar() {
    if (!this.nuevoRef()) return;
    this.items.update((l) => [...l, { tipo: this.nuevoTipo(), ref: this.nuevoRef() }]);
    this.nuevoRef.set('');
    this.itemsCambiados = true;
  }
  quitar(i: number) { this.items.update((l) => l.filter((_, k) => k !== i)); this.itemsCambiados = true; }
  mover(i: number, d: number) {
    this.items.update((l) => {
      const c = [...l];
      [c[i], c[i + d]] = [c[i + d], c[i]];
      return c;
    });
    this.itemsCambiados = true;
  }

  // ---- guardar
  guardar() {
    const v = this.v();
    const faltan: string[] = [];
    if (!v['nombre_ruta']) faltan.push('el nombre');
    if (!v['id_estado_origen'] || !v['nombre_municipio_origen']) faltan.push('el origen');
    if (!v['id_estado_destino'] || !v['nombre_municipio_destino']) faltan.push('el destino');
    if (!this.categorias().length) faltan.push('al menos una categoría');
    if (this.tipoRuta() === 'dinamica' && !this.modalidades().length) faltan.push('al menos una modalidad de desplazamiento');
    if (this.esInstitucion() && !this.id && !v['id_guia']) faltan.push('el guía');
    if (!this.items().length) faltan.push('al menos un elemento en el itinerario');
    if (!this.idViaDefecto()) faltan.push('la vía de los tramos');
    if (faltan.length) { this.error.set(`Falta: ${faltan.join(', ')}.`); return; }

    const cuerpo: Record<string, any> = {
      nombre_ruta: v['nombre_ruta'], id_estado_origen: Number(v['id_estado_origen']), nombre_municipio_origen: v['nombre_municipio_origen'],
      id_estado_destino: Number(v['id_estado_destino']), nombre_municipio_destino: v['nombre_municipio_destino'],
      duracion_min: Number(v['duracion_min']), nivel_dificultad: v['nivel_dificultad'], horario_inicio: v['horario_inicio'],
      narracion: v['narracion'] ?? null, categorias: this.categorias().map(Number),
      id_via_defecto: Number(this.idViaDefecto()),
    };
    if (this.tipoRuta() === 'dinamica') cuerpo['modalidades'] = this.modalidades().map(Number);
    if (this.esInstitucion() && v['id_guia']) cuerpo['id_guia'] = Number(v['id_guia']);
    if (!this.id || this.itemsCambiados) cuerpo['items'] = this.items().map((i) => ({ tipo: i.tipo, ref: i.tipo === 'hito' ? Number(i.ref) : i.ref }));

    this.enviando.set(true);
    this.error.set('');
    const peticion = this.id
      ? this.http.put<{ mensaje: string }>(`/api/rutas/${this.id}`, cuerpo)
      : this.http.post<{ mensaje: string; id: number }>('/api/rutas', cuerpo);
    peticion.subscribe({
      next: (r: any) => this.router.navigate(['/rutas', this.id ?? r.id]),
      error: (e) => { this.enviando.set(false); this.error.set(textoError(e)); },
    });
  }
}
