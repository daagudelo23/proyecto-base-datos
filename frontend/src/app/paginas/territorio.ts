// MODULO DE SALOME: Territorio y Categorias (pantalla).
// Ya muestra los listados con paginado, busqueda y orden. Falta lo que le toca a Salome:
//   TODO 1  Formularios para crear, editar y borrar (botones "Nuevo", "Editar", "Borrar").
//   TODO 2  Mostrar los municipios y parroquias de un estado al hacer clic en una fila.
// Guia paso a paso: docs/tareas_salome.md
import { Component, signal } from '@angular/core';
import { Columna, TablaPaginada } from '../compartido/tabla-paginada';

@Component({
  selector: 'app-territorio',
  imports: [TablaPaginada],
  template: `
    <h1>Territorio y categorías</h1>
    <div class="pestanas">
      <button type="button" [class.secundario]="pestana() !== 'estados'" (click)="pestana.set('estados')">Estados</button>
      <button type="button" [class.secundario]="pestana() !== 'categorias'" (click)="pestana.set('categorias')">Categorías</button>
    </div>

    @if (pestana() === 'estados') {
      <app-tabla-paginada url="/api/territorio/estados" [columnas]="colEstados" ordenInicial="nombre_estado" [pieTotales]="false" />
    } @else {
      <app-tabla-paginada url="/api/territorio/categorias" [columnas]="colCategorias" ordenInicial="nombre" [pieTotales]="false" />
    }
  `,
  styles: `.pestanas { display: flex; gap: .5rem; margin-bottom: .75rem; }`,
})
export class Territorio {
  pestana = signal<'estados' | 'categorias'>('estados');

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
}
