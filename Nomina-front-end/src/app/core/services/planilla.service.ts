import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PlanillaCrearDto,
  PlanillaRespuestaDto,
  PlanillaDetalleDto,
  ReportePlanillaDto
} from '../models/planilla.model';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PlanillaService {
  private http = inject(HttpClient);
private baseUrl = `${environment.apiUrl}/api/planillas`;

  listar(anio?: number): Observable<PlanillaRespuestaDto[]> {
    let params = new HttpParams();
    if (anio) params = params.set('anio', anio.toString());
    return this.http.get<PlanillaRespuestaDto[]>(this.baseUrl, { params });
  }

  obtenerDetalle(id: string): Observable<PlanillaDetalleDto> {
    return this.http.get<PlanillaDetalleDto>(`${this.baseUrl}/${id}`);
  }

  obtenerReporte(id: string): Observable<ReportePlanillaDto> {
    return this.http.get<ReportePlanillaDto>(`${this.baseUrl}/${id}/reporte`);
  }

  crear(dto: PlanillaCrearDto): Observable<PlanillaRespuestaDto> {
    return this.http.post<PlanillaRespuestaDto>(this.baseUrl, dto);
  }

  calcular(id: string): Observable<PlanillaRespuestaDto> {
    return this.http.post<PlanillaRespuestaDto>(`${this.baseUrl}/${id}/calcular`, {});
  }

  aprobar(id: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/aprobar`, {});
  }

  pagar(id: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/pagar`, {});
  }

  descargarBoletasPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/boletas/pdf`, {
      responseType: 'blob'
    });
  }
}