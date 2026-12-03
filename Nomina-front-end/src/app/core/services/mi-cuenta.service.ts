import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface HorarioDto {
  horaEntrada: string;
  horaSalida: string;
  diasLaborales: number[];
}

export interface MiCuentaDto {
  id: string;
  identificacion: string;
  nombre: string;
  correo: string;                  // correo de acceso: solo lo cambia RR.HH.
  correoContacto: string | null;   // editable
  telefono: string | null;         // editable
  rol: string;
  departamento: string;
  puesto: string;
  jefaturaDirecta: string | null;
  fechaIngreso: string;
  tipoJornada: string;
  horario: HorarioDto;
  fotoUrl: string | null;
  debeCambiarPassword: boolean;
}

export interface MiCuentaActualizarRequest {
  telefono: string | null;
  correoContacto: string | null;
}

export interface CambiarPasswordRequest {
  passwordActual: string;
  passwordNueva: string;
}

@Injectable({ providedIn: 'root' })
export class MiCuentaService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/api/mi-cuenta`;

  obtener(): Observable<MiCuentaDto> {
    return this.http.get<MiCuentaDto>(this.url);
  }

  // El backend rechaza la cadena vacía: un campo en blanco debe viajar como null
  actualizar(body: MiCuentaActualizarRequest): Observable<MiCuentaDto> {
    return this.http.put<MiCuentaDto>(this.url, {
      telefono: this.vacioANull(body.telefono),
      correoContacto: this.vacioANull(body.correoContacto),
    });
  }

  // Endpoint que ya existe en el backend
  cambiarPassword(body: CambiarPasswordRequest): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/api/auth/password`, body);
  }

  private vacioANull(valor: string | null | undefined): string | null {
    const texto = valor?.trim();
    return texto ? texto : null;
  }
}