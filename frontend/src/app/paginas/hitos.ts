import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Columna, TablaPaginada } from '../compartido/tabla-paginada';

@Component({
  selector: 'app-hitos',
  imports: [FormsModule, TablaPaginada],
  template: `
    <h1>Hitos turísticos</h1>
    <div class="filtros">
      <label>Estado
        <select [ngModel]="idEstado()" (ngModelChange)="idEstado.set($event)">
          <option value="">Todos</option>
          @for (e of estados(); track e.id_estado) { <option [value]="e.id_estado">{{ e.nombre_estado }}</option> }
        </select>
      </label>
      <label>Estado operativo
        <select [ngModel]="estadoOp()" (ngModelChange)="estadoOp.set($event)">
          <option value="">Todos</option>
          @for (o of operativos; track o) { <option [value]="o">{{ o }}</option> }
        </select>
      </label>
    </div>
    <app-tabla-paginada url="/api/hitos" [columnas]="columnas" [filtros]="filtros()" ordenInicial="nombre"
      [clicables]="true" (filaClick)="abrir($event)" [pieTotales]="false" />
  `,
})
export class Hitos {
  private http = inject(HttpClient);
  private router = inject(Router);

  estados = signal<{ id_estado: number; nombre_estado: string }[]>([]);
  idEstado = signal('');
  estadoOp = signal('');
  operativos = ['disponible', 'en restauración', 'clausurado temporalmente', 'cerrado permanentemente'];

  columnas: Columna[] = [
    { campo: 'nombre', titulo: 'Hito' },
    { campo: 'nombre_estado', titulo: 'Estado' },
    { campo: 'nombre_municipio', titulo: 'Municipio' },
    { campo: 'categorias', titulo: 'Categorías' },
    { campo: 'estado_operativo', titulo: 'Estado operativo', tipo: 'estado' },
    { campo: 'calificacion_promedio', titulo: 'Calificación', tipo: 'decimal' },
    { campo: 'n_rutas', titulo: 'Rutas', tipo: 'numero' },
    { campo: 'incidencias_activas', titulo: 'Incidencias', tipo: 'numero' },
  ];

  constructor() {
    this.http.get<{ id_estado: number; nombre_estado: string }[]>('/api/catalogos/estados').subscribe((r) => this.estados.set(r));
  }

  // computed: el objeto solo cambia cuando cambia un filtro (si no, la tabla recargaria sin parar)
  filtros = computed(() => ({ id_estado: this.idEstado(), estado_operativo: this.estadoOp() }));
  abrir(fila: Record<string, unknown>) { this.router.navigate(['/hitos', fila['id_hito']]); }
}
