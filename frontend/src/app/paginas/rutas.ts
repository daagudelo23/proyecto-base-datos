import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Columna, TablaPaginada } from '../compartido/tabla-paginada';

@Component({
  selector: 'app-rutas',
  imports: [FormsModule, TablaPaginada],
  template: `
    <h1>Rutas turísticas</h1>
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
      [clicables]="true" (filaClick)="abrir($event)" [pieTotales]="false" />
  `,
})
export class Rutas {
  private http = inject(HttpClient);
  private router = inject(Router);

  estados = signal<{ id_estado: number; nombre_estado: string }[]>([]);
  idEstado = signal('');
  nivel = signal('');
  tipo = signal('');
  semaforo = signal('');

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
  abrir(fila: Record<string, unknown>) { this.router.navigate(['/rutas', fila['id_ruta']]); }
}
