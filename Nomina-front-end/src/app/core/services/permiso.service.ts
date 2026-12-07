
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PermisoSolicitud,
  PermisoGuardar,
  ResolverPermiso,
  TipoPermiso
} from '../models/permiso.model';

@Injectable({
  providedIn: 'root'
})
export class PermisoService {

  private baseUrl = 'https://localhost:7296/api';
private apiUrl = `${this.baseUrl}/Permisos`;

  constructor(private http: HttpClient) {}

  obtenerPermisos(
    usuarioId?: string,
    estado?: string,
    tipoId?: string,
    desde?: string,
    hasta?: string
  ): Observable<PermisoSolicitud[]> {

    let params = new HttpParams();

    if (usuarioId) params = params.set('usuarioId', usuarioId);
    if (estado && estado !== 'Todos') params = params.set('estado', estado);
    if (tipoId && tipoId !== 'Todos') params = params.set('tipoId', tipoId);
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);

    return this.http.get<PermisoSolicitud[]>(
      this.apiUrl,
      { params }
    );
  }

  obtenerPorId(id: string): Observable<PermisoSolicitud> {
    return this.http.get<PermisoSolicitud>(
      `${this.apiUrl}/${id}`
    );
  }

obtenerTiposPermiso(): Observable<TipoPermiso[]> {
  return this.http.get<TipoPermiso[]>(`${this.baseUrl}/tipos-permiso`);
}

  clasificarGoce(id: string, conGoce: boolean): Observable<any> {
  return this.http.patch(
    `${this.apiUrl}/${id}/clasificar-goce`,
    { conGoce }
  );
  } 

  crearSolicitud(
    solicitud: PermisoGuardar
  ): Observable<PermisoSolicitud> {
    return this.http.post<PermisoSolicitud>(
      this.apiUrl,
      solicitud
    );
  }

  actualizarSolicitud(
    id: string,
    solicitud: PermisoGuardar
  ): Observable<PermisoSolicitud> {
    return this.http.put<PermisoSolicitud>(
      `${this.apiUrl}/${id}`,
      solicitud
    );
  }

  cancelarSolicitud(id: string): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/${id}/cancelar`,
      {}
    );
  }

  aprobarSolicitud(
    id: string,
    resolucion?: ResolverPermiso
  ): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/${id}/aprobar`,
      resolucion ?? {}
    );
  }

  rechazarSolicitud(
    id: string,
    resolucion: ResolverPermiso
  ): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/${id}/rechazar`,
      resolucion
    );
  }
}
