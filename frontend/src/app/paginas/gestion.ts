// Pantalla /gestion/:clave -> muestra el CRUD de la entidad indicada (vias, paradas, servicios, incidencias...).
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { CrudPagina } from '../compartido/crud-pagina';
import { ENTIDADES, perfilesDe } from '../compartido/entidades';
import { Sesion } from '../core/sesion';

@Component({
  selector: 'app-gestion',
  imports: [CrudPagina],
  template: `
    @if (entidad(); as e) {
      @if (permitido()) { <app-crud-pagina [entidad]="e" /> }
      @else { <p class="error">Tu perfil no tiene acceso a esta pantalla.</p> }
    } @else { <p class="error">Esa pantalla no existe.</p> }
  `,
})
export class Gestion {
  private sesion = inject(Sesion);
  private clave = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('entidad') ?? '')), { initialValue: '' });
  entidad = computed(() => ENTIDADES[this.clave()]);
  permitido = computed(() => perfilesDe(this.clave()).includes(this.sesion.usuario()?.perfil ?? ''));
}
