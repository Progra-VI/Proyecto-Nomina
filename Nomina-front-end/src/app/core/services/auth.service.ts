import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://localhost:7296/api/auth';

  constructor(private http: HttpClient) {}

  login(credentials: { correo: string; password: string }): Observable<any> {
  return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
    tap(response => {
      localStorage.setItem('token', response.token);

      // Mantener los datos básicos que utiliza el dashboard
      localStorage.setItem('usuario', JSON.stringify({
        id: response.id,
        nombre: response.nombre,
        rol: response.rol
      }));
    })
  );
}

  obtenerUsuario(): any {
    const usuario = localStorage.getItem('usuario');
    return usuario ? JSON.parse(usuario) : null;
  }

  obtenerUsuarioActual(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/me`).pipe(
      tap(usuario => {
        localStorage.setItem('usuario', JSON.stringify(usuario));
      })
    );
  }

  cerrarSesion(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }

  obtenerToken(): string | null {
    return localStorage.getItem('token');
  }
  
}
