import { Component } from '@angular/core';
import { CrudPagina } from '../compartido/crud-pagina';
import { HITOS } from '../compartido/entidades';

// Hitos: listado con paginado, busqueda y orden. La institucion y el administrador pueden crear, editar y eliminar.
@Component({
  selector: 'app-hitos',
  imports: [CrudPagina],
  template: `<app-crud-pagina [entidad]="hitos" />`,
})
export class Hitos {
  hitos = HITOS;
}
