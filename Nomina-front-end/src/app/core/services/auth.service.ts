import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5288/api/auth';

  constructor(private http: HttpClient) {}

  login(credentials: { correo: string; password: string }): Observable<any> {
<<<<<<< Updated upstream
    return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        localStorage.setItem('usuario', JSON.stringify({
          id: response.id,
          nombre: response.nombre,
          rol: response.rol
        }));
=======
  return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
    tap(response => {
      localStorage.setItem('token', response.token);

    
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
>>>>>>> Stashed changes
      })
    );
  }

  obtenerUsuario() {
    const usuario = localStorage.getItem('usuario');
    return usuario ? JSON.parse(usuario) : null;
  }

  cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }

  obtenerToken(): string | null {
    return localStorage.getItem('token');
  }
}