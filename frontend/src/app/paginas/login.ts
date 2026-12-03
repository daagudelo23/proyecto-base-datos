import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Sesion } from '../core/sesion';
import { textoError } from '../core/mensajes';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="centro">
      <form class="tarjeta formulario" (ngSubmit)="entrar()">
        <h1>RutasVenezuela</h1>
        <p class="suave">Plataforma de rutas turísticas y culturales de Venezuela</p>

        <label>Identificador (cédula, RIF, RTN/licencia)
          <input name="identificador" [(ngModel)]="identificador" autocomplete="username" required />
        </label>
        <label>Contraseña
          <input name="clave" type="password" [(ngModel)]="clave" autocomplete="current-password" required />
        </label>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <button type="submit" [disabled]="cargando()">{{ cargando() ? 'Entrando...' : 'Entrar' }}</button>

        <p class="suave">¿Eres turista? <a routerLink="/registro">Crea tu cuenta de visitante</a></p>

        <details>
          <summary>Cuentas de demostración</summary>
          <p class="suave">Contraseña de todas: <code>Demo1234</code> (administrador: <code>Demo-admin-1</code>)</p>
          @for (c of demo; track c.ident) {
            <button type="button" class="secundario chico" (click)="usar(c.ident, c.clave)">{{ c.nombre }}</button>
          }
        </details>
      </form>
    </div>
  `,
  styles: `
    .centro { min-height: 100vh; display: grid; place-items: center; padding: 1rem; }
    .formulario { width: min(26rem, 100%); display: flex; flex-direction: column; gap: .9rem; }
    h1 { margin: 0; color: var(--primario); }
    p { margin: 0; }
    details { margin-top: .5rem; }
    .chico { padding: .25rem .6rem; margin: .2rem .2rem 0 0; font-size: .85rem; }
    code { background: var(--fondo-cabecera); padding: .05rem .35rem; border-radius: 4px; }
  `,
})
export class Login {
  private sesion = inject(Sesion);
  private router = inject(Router);

  identificador = '';
  clave = '';
  cargando = signal(false);
  error = signal('');

  demo = [
    { nombre: 'Visitante', ident: 'V-12173461', clave: 'Demo1234' },
    { nombre: 'Guía', ident: 'RTN-2019-0107/LIC-VE-0107', clave: 'Demo1234' },
    { nombre: 'Comercio', ident: 'J-31000019-0', clave: 'Demo1234' },
    { nombre: 'Institución', ident: 'J-30011111-1', clave: 'Demo1234' },
    { nombre: 'Administrador', ident: 'admin', clave: 'Demo-admin-1' },
  ];

  usar(ident: string, clave: string) { this.identificador = ident; this.clave = clave; }

  entrar() {
    this.cargando.set(true);
    this.error.set('');
    this.sesion.iniciar(this.identificador.trim(), this.clave).subscribe({
      next: () => this.router.navigateByUrl('/inicio'),
      error: (e) => { this.error.set(textoError(e)); this.cargando.set(false); },
    });
  }
}
