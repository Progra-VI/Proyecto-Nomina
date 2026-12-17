import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
export interface AsistenciaDto {
  id: string;
  usuarioId: string;
  nombreEmpleado: string;
  fecha: string;
  horaEntrada: string | null;
  horaSalida: string | null;
  tardia: boolean;
  minutosTardia: number;
  salidaAnticipada: boolean;
  minutosSalidaAnticipada: number;
  horasTrabajadas: number;
  ajustada: boolean;
  horaEntradaProgramada: string;
horaSalidaProgramada: string;
diasLaborales: number[];
tipoJornada: string;
}
export interface ResumenAsistenciaDto {
  usuarioId: string;
  nombreEmpleado: string;
  anio: number;
  mes: number;
  diasLaborados: number;
  tardias: number;
  salidasAnticipadas: number;
  ausenciasJustificadas: number;
  ausenciasInjustificadas: number;
  horasTrabajadas: number;
  fechasAusencia: string[];
}

export interface AjusteAsistenciaRequest {
  usuarioId: string;
  fecha: string;
  horaEntrada: string | null;
  horaSalida: string | null;
  justificacion: string;
}

@Injectable({ providedIn: 'root' })
export class AsistenciaService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/asistencia`;

  marcar(tipo: 'entrada' | 'salida'): Observable<AsistenciaDto> {
    return this.http.post<AsistenciaDto>(`${this.url}/${tipo}`, {});
  }

  miHistorial(desde?: string, hasta?: string): Observable<AsistenciaDto[]> {
    return this.http.get<AsistenciaDto[]>(`${this.url}/mia`, { params: this.rango(desde, hasta) });
  }

  listar(usuarioId?: string, departamentoId?: string, desde?: string, hasta?: string): Observable<AsistenciaDto[]> {
    let params = this.rango(desde, hasta);
    if (usuarioId) params = params.set('usuarioId', usuarioId);
    if (departamentoId) params = params.set('departamentoId', departamentoId);
    return this.http.get<AsistenciaDto[]>(this.url, { params });
  }

  resumen(
  usuarioId?: string,
  anio?: number,
  mes?: number
): Observable<ResumenAsistenciaDto[]> {
  let params = new HttpParams();

  if (usuarioId) params = params.set('usuarioId', usuarioId);
  if (anio) params = params.set('anio', anio);
  if (mes) params = params.set('mes', mes);

  return this.http.get<ResumenAsistenciaDto[]>(
    `${this.url}/resumen`,
    { params }
  );
}

  ajustar(body: AjusteAsistenciaRequest): Observable<void> {
    return this.http.put<void>(`${this.url}/ajuste`, body);
  }

  private rango(desde?: string, hasta?: string): HttpParams {
    let p = new HttpParams();
    if (desde) p = p.set('desde', desde);
    if (hasta) p = p.set('hasta', hasta);
    return p;
  }

  
}