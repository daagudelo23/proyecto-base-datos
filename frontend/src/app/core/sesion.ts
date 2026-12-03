// Sesion del usuario: guarda el token y el perfil en el navegador (sessionStorage).
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export interface Usuario {
  id: number;
  perfil: 'visitante' | 'guia' | 'comercio' | 'funcionario' | 'admin';
  ident: string;
}

const CLAVE = 'rutasvenezuela.sesion';

@Injectable({ providedIn: 'root' })
export class Sesion {
  private http = inject(HttpClient);
  private router = inject(Router);

  private estado = signal<{ token: string; usuario: Usuario } | null>(this.leer());
  readonly usuario = computed(() => this.estado()?.usuario ?? null);
  readonly token = computed(() => this.estado()?.token ?? null);
  readonly activa = computed(() => this.estado() !== null);

  private leer() {
    try {
      const texto = sessionStorage.getItem(CLAVE);
      return texto ? JSON.parse(texto) : null;
    } catch {
      return null;
    }
  }

  iniciar(identificador: string, clave: string) {
    return this.http.post<{ token: string; usuario: Usuario }>('/api/auth/login', { identificador, clave }).pipe(
      tap((r) => {
        sessionStorage.setItem(CLAVE, JSON.stringify(r));
        this.estado.set(r);
      }),
    );
  }

  // Guarda una sesion ya iniciada (por ejemplo, la que devuelve el registro de un visitante)
  entrar(r: { token: string; usuario: Usuario }) {
    sessionStorage.setItem(CLAVE, JSON.stringify(r));
    this.estado.set(r);
  }

  cerrar() {
    sessionStorage.removeItem(CLAVE);
    this.estado.set(null);
    this.router.navigateByUrl('/login');
  }
}
