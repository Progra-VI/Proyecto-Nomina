import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AsistenciaService, AsistenciaDto } from '../../core/services/asistencia.service';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';

@Component({
  selector: 'app-asistencia',
  standalone: true,
  imports: [CommonModule, FormsModule, BotonDashboardComponent],
  templateUrl: './asistencia.component.html',
  styleUrl: './asistencia.component.css'
})
export class AsistenciaComponent implements OnInit, OnDestroy {
  fechaActual = '';
  horaActual = '';
  mensajeAlerta = '';
  vistaActiva: 'marcas' | 'resumen' = 'marcas';

  filtroEmpleado = '';
  filtroDepartamento = 'Todos';
  filtroFechaInicio = '';
  filtroFechaFin = '';

  registros: AsistenciaDto[] = [];
  resumenMensual: any[] = [];
  miRegistroHoy: AsistenciaDto | null = null;

  registroEditando: AsistenciaDto | null = null;
  editEntrada = '';
  editSalida = '';
  editJustificacion = '';

  rol = this.leerRol();
  usuarioActualId = this.leerUsuarioId();

  get esRRHH(): boolean { return this.rol === 'RRHH'; }
  get puedeVerTodos(): boolean { return this.rol === 'RRHH' || this.rol === 'Jefatura'; }
  get misRegistros(): AsistenciaDto[] {
    return this.registros.filter(
      r => r.usuarioId === this.usuarioActualId
    );
  }

  get registrosEquipo(): AsistenciaDto[] {
    return this.registros.filter(
      r => r.usuarioId !== this.usuarioActualId
    );
  }

  get puedeMarcarEntrada(): boolean {
    return !this.miRegistroHoy?.horaEntrada;
  }

  get puedeMarcarSalida(): boolean {
    return !!this.miRegistroHoy?.horaEntrada && !this.miRegistroHoy?.horaSalida;
  }

  puedeAjustar(_reg: AsistenciaDto): boolean {
    return this.esRRHH;
  }

  private leerTokenPayload(): Record<string, any> | null {
    try {
      const token = localStorage.getItem('token');
      if (!token) return null;
      return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }

  private leerRol(): string {
    const payload = this.leerTokenPayload();
    if (!payload) return '';
    return payload['role']
      ?? payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
      ?? '';
  }

  private leerUsuarioId(): string {
    const payload = this.leerTokenPayload();
    if (!payload) return '';
    return payload['sub']
      ?? payload['nameid']
      ?? payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']
      ?? '';
  }

  private fechaHoyLocal(): string {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  cargarMiEstadoHoy(): void {
    const hoy = this.fechaHoyLocal();

    this.asistenciaService.miHistorial(hoy, hoy).subscribe({
      next: data => {
        this.miRegistroHoy = data[0] ?? null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.miRegistroHoy = null;
        this.cdr.detectChanges();
      }
    });
  }

  private relojInterval?: ReturnType<typeof setInterval>;

  constructor(
    private asistenciaService: AsistenciaService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.actualizarReloj();
    this.relojInterval = setInterval(() => this.actualizarReloj(), 1000);
    this.cargarDatos();
    this.cargarMiEstadoHoy();
  }

  ngOnDestroy(): void {
    if (this.relojInterval) clearInterval(this.relojInterval);
  }

  private actualizarReloj(): void {
    const ahora = new Date();
    this.fechaActual = ahora.toLocaleDateString('es-CR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    this.horaActual = ahora.toTimeString().slice(0, 8);
    this.cdr.detectChanges();
  }

  cargarDatos(): void {
    const peticion = this.puedeVerTodos
      ? this.asistenciaService.listar(undefined, undefined, this.filtroFechaInicio, this.filtroFechaFin)
      : this.asistenciaService.miHistorial(this.filtroFechaInicio, this.filtroFechaFin);

    peticion.subscribe({
      next: data => {
        this.registros = data;
        this.cdr.detectChanges();
      },
      error: err => {
        this.mensajeAlerta = err.error?.mensaje ?? 'No se pudieron cargar los registros.';
        this.cdr.detectChanges();
      }
    });
  }

  limpiarFiltros(): void {
    this.filtroEmpleado = '';
    this.filtroDepartamento = 'Todos';
    this.filtroFechaInicio = '';
    this.filtroFechaFin = '';
    this.cargarDatos();
  }

  marcar(tipo: 'entrada' | 'salida'): void {
    console.log('Clic en marcar:', tipo);
    this.asistenciaService.marcar(tipo).subscribe({
      next: () => {
        this.mensajeAlerta = tipo === 'entrada'
          ? 'Entrada registrada correctamente.'
          : 'Salida registrada correctamente.';
        this.cargarDatos();
        this.cargarMiEstadoHoy();
        this.cdr.detectChanges();
      },
      error: err => {
        console.error('Error al marcar:', err);
        this.mensajeAlerta = err.error?.mensaje ?? 'No se pudo registrar la marca.';
        this.cdr.detectChanges();
      }
    });
  }

  abrirAjuste(reg: AsistenciaDto): void {
    if (!this.puedeAjustar(reg)) {
      this.mensajeAlerta = 'No tienes permisos para ajustar registros de asistencia.';
      return;
    }
    this.registroEditando = reg;
    this.editEntrada = reg.horaEntrada ?? '';
    this.editSalida = reg.horaSalida ?? '';
    this.editJustificacion = '';
  }

  cerrarAjuste(): void {
    this.registroEditando = null;
    this.editJustificacion = '';
  }

  guardarAjuste(): void {
    if (!this.registroEditando || !this.editJustificacion.trim()) return;

    this.asistenciaService.ajustar({
      usuarioId: this.registroEditando.usuarioId,
      fecha: this.registroEditando.fecha,
      horaEntrada: this.editEntrada || null,
      horaSalida: this.editSalida || null,
      justificacion: this.editJustificacion.trim()
    }).subscribe({
      next: () => {
        this.mensajeAlerta = 'Ajuste de asistencia guardado.';
        this.cerrarAjuste();
        this.cargarDatos();
        this.cargarMiEstadoHoy();
        this.cdr.detectChanges();
      },
      error: err => {
        this.mensajeAlerta = err.error?.mensaje ?? 'No se pudo guardar el ajuste.';
        this.cdr.detectChanges();
      }
    });
  }
}