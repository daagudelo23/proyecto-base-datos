// Registro de un visitante nuevo (auto-registro). Crea el usuario y su perfil en una sola operacion.
import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Sesion, Usuario } from '../core/sesion';
import { textoError } from '../core/mensajes';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="centro">
      <form class="tarjeta formulario" (ngSubmit)="registrar()" autocomplete="off">
        <h1>Crear cuenta de visitante</h1>
        <div class="grid">
          <label>Tipo de documento *
            <select name="tipoDocumento" [(ngModel)]="d.tipoDocumento">
              <option value="cedula">Cédula</option><option value="pasaporte">Pasaporte</option>
            </select></label>
          <label>Número de documento *
            <input name="identificador" [(ngModel)]="d.identificador" placeholder="V-12345678" /></label>
          <label>Nombres *<input name="nombres" [(ngModel)]="d.nombres" /></label>
          <label>Apellidos *<input name="apellidos" [(ngModel)]="d.apellidos" /></label>
          <label>Correo electrónico *<input name="correo" type="email" [(ngModel)]="d.correo" /></label>
          <label>Contraseña * (mín. 8 caracteres)<input name="clave" type="password" [(ngModel)]="d.clave" /></label>
          <label>País de origen *<input name="pais" [(ngModel)]="d.pais" /></label>
          <label>Idioma nativo *<input name="idioma" [(ngModel)]="d.idioma" /></label>
          <label>Teléfono de emergencia *<input name="telefonoEmergencia" [(ngModel)]="d.telefonoEmergencia" /></label>
          <label>Grupo sanguíneo *
            <select name="grupoSanguineo" [(ngModel)]="d.grupoSanguineo">
              @for (g of grupos; track g) { <option [value]="g">{{ g }}</option> }
            </select></label>
        </div>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <button type="submit" [disabled]="enviando()">{{ enviando() ? 'Creando...' : 'Crear cuenta' }}</button>
        <p class="suave">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></p>
      </form>
    </div>
  `,
  styles: `
    .centro { min-height: 100vh; display: grid; place-items: center; padding: 1rem; }
    .formulario { width: min(40rem, 100%); display: flex; flex-direction: column; gap: .9rem; }
    h1 { margin: 0; color: var(--primario); font-size: 1.4rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: .7rem 1rem; }
    p { margin: 0; }
  `,
})
export class Registro {
  private http = inject(HttpClient);
  private router = inject(Router);
  private sesion = inject(Sesion);

  grupos = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
  d = {
    tipoDocumento: 'cedula', identificador: '', nombres: '', apellidos: '', correo: '', clave: '', pais: 'Venezuela',
    idioma: 'español', telefonoEmergencia: '', grupoSanguineo: 'O+',
  };
  enviando = signal(false);
  error = signal('');

  registrar() {
    const faltan = Object.entries(this.d).filter(([, v]) => !String(v).trim());
    if (faltan.length) { this.error.set('Completa todos los datos.'); return; }
    if (this.d.clave.length < 8) { this.error.set('La contraseña debe tener al menos 8 caracteres.'); return; }
    this.enviando.set(true);
    this.error.set('');
    this.http.post<{ token: string; usuario: Usuario }>('/api/auth/registro', this.d).subscribe({
      next: (r) => { this.sesion.entrar(r); this.router.navigateByUrl('/inicio'); },
      error: (e) => { this.enviando.set(false); this.error.set(textoError(e)); },
    });
  }
}
