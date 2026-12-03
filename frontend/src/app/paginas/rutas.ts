import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AccionTabla, Columna, TablaPaginada } from '../compartido/tabla-paginada';
import { Sesion } from '../core/sesion';
import { textoError } from '../core/mensajes';

@Component({
  selector: 'app-rutas',
  imports: [FormsModule, RouterLink, TablaPaginada],
  template: `
    <div class="encabezado">
      <h1>Rutas turísticas</h1>
      <span class="espacio"></span>
      @if (puedeCrear()) { <a routerLink="/rutas/nueva"><button type="button">+ Nueva ruta</button></a> }
    </div>
    <p class="suave">Haz clic en una ruta para ver su itinerario. {{ ayuda() }}</p>
    @if (mensaje()) { <p class="exito">{{ mensaje() }}</p> }
    @if (error()) { <p class="error">{{ error() }}</p> }

    <div class="filtros">
      <label>Estado de origen
        <select [ngModel]="idEstado()" (ngModelChange)="idEstado.set($event)">
          <option value="">Todos</option>
          @for (e of estados(); track e.id_estado) { <option [value]="e.id_estado">{{ e.nombre_estado }}</option> }
        </select>
      </label>
      <label>Dificultad
        <select [ngModel]="nivel()" (ngModelChange)="nivel.set($event)">
          <option value="">Todas</option>
          @for (n of ['fácil', 'moderado', 'difícil']; track n) { <option [value]="n">{{ n }}</option> }
        </select>
      </label>
      <label>Tipo
        <select [ngModel]="tipo()" (ngModelChange)="tipo.set($event)">
          <option value="">Todas</option>
          <option value="fija">Fija (curada)</option>
          <option value="dinamica">Dinámica (de visitantes)</option>
        </select>
      </label>
      <label>Semáforo
        <select [ngModel]="semaforo()" (ngModelChange)="semaforo.set($event)">
          <option value="">Todos</option>
          @for (s of ['verde', 'amarillo', 'rojo']; track s) { <option [value]="s">{{ s }}</option> }
        </select>
      </label>
    </div>
    <app-tabla-paginada url="/api/rutas" [columnas]="columnas" [filtros]="filtros()" ordenInicial="nombre_ruta"
      [clicables]="true" (filaClick)="abrir($event)" [pieTotales]="false" [acciones]="acciones()" [version]="version()" />
  `,
  styles: `
    .encabezado { display: flex; align-items: center; gap: 1rem; }
    .espacio { flex: 1; }
    .exito { color: #14532d; background: #d7f3df; padding: .5rem .8rem; border-radius: 8px; }
    .error { color: var(--rojo); }
  `,
})
export class Rutas {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sesion = inject(Sesion);

  estados = signal<{ id_estado: number; nombre_estado: string }[]>([]);
  idEstado = signal('');
  nivel = signal('');
  tipo = signal('');
  semaforo = signal('');
  version = signal(0);
  mensaje = signal('');
  error = signal('');

  perfil = computed(() => this.sesion.usuario()?.perfil ?? '');
  puedeCrear = computed(() => ['visitante', 'guia', 'funcionario', 'admin'].includes(this.perfil()));
  ayuda = computed(() => ({
    visitante: 'Puedes crear tus propias rutas dinámicas y administrarlas.',
    guia: 'Puedes crear y administrar tus rutas fijas.',
    funcionario: 'Puedes administrar las rutas fijas.',
    admin: 'Puedes administrar todas las rutas.',
    comercio: '',
  } as Record<string, string>)[this.perfil()] ?? '');

  columnas: Columna[] = [
    { campo: 'nombre_ruta', titulo: 'Ruta' },
    { campo: 'estado_origen', titulo: 'Estado de origen' },
    { campo: 'nombre_municipio_origen', titulo: 'Municipio' },
    { campo: 'tipo_ruta', titulo: 'Tipo' },
    { campo: 'duracion_min', titulo: 'Duración (min)', tipo: 'numero' },
    { campo: 'nivel_dificultad', titulo: 'Dificultad' },
    { campo: 'categorias', titulo: 'Categorías' },
    { campo: 'calificacion_promedio', titulo: 'Calificación', tipo: 'decimal' },
    { campo: 'semaforo', titulo: 'Semáforo', tipo: 'estado' },
  ];

  constructor() {
    this.http.get<{ id_estado: number; nombre_estado: string }[]>('/api/catalogos/estados').subscribe((r) => this.estados.set(r));
  }

  filtros = computed(() => ({
    id_estado_origen: this.idEstado(), nivel: this.nivel(), tipo: this.tipo(), semaforo: this.semaforo(),
  }));

  // La ruta se puede editar o eliminar si es del usuario (o si es institucion / administrador)
  private esMia(f: Record<string, unknown>): boolean {
    const u = this.sesion.usuario();
    if (!u) return false;
    if (u.perfil === 'funcionario' || u.perfil === 'admin') return true;
    if (u.perfil === 'guia') return f['id_guia'] === u.id;
    if (u.perfil === 'visitante') return f['id_creador'] === u.id;
    return false;
  }

  acciones = computed<AccionTabla[]>(() => this.puedeCrear() ? [
    { etiqueta: 'Editar', visible: (f) => this.esMia(f), ejecutar: (f) => this.router.navigate(['/rutas', f['id_ruta'], 'editar']) },
    { etiqueta: 'Eliminar', peligro: true, visible: (f) => this.esMia(f), ejecutar: (f) => this.eliminar(f) },
  ] : []);

  abrir(fila: Record<string, unknown>) { this.router.navigate(['/rutas', fila['id_ruta']]); }

  eliminar(fila: Record<string, unknown>) {
    if (!window.confirm(`¿Eliminar la ruta «${fila['nombre_ruta']}»? Esta acción no se puede deshacer.`)) return;
    this.mensaje.set(''); this.error.set('');
    this.http.delete<{ mensaje: string }>(`/api/rutas/${fila['id_ruta']}`).subscribe({
      next: (r) => { this.mensaje.set(r.mensaje); this.version.update((n) => n + 1); },
      error: (e) => this.error.set(textoError(e)),
    });
  }
}
