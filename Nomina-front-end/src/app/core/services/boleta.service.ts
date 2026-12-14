import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BoletaDto } from '../models/planilla.model';

@Injectable({ providedIn: 'root' })
export class BoletaService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/boletas`;

  mias(): Observable<BoletaDto[]> {
    return this.http.get<BoletaDto[]>(`${this.url}/mias`);
  }

  descargarPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.url}/${id}/pdf`, { responseType: 'blob' });
  }
}