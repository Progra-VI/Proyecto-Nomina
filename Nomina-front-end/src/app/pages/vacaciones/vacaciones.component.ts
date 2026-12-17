import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { VacacionService } from '../../core/services/vacacion.service';
import { AuthService } from '../../core/services/auth.service';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';

import {
  VacacionSolicitud,
  SaldoVacaciones,
  VacacionGuardar
} from '../../core/models/vacacion.model';

@Component({
  selector: 'app-vacaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, BotonDashboardComponent],
  templateUrl: './vacaciones.component.html',
  styleUrl: './vacaciones.component.css'
})
export class VacacionesComponent implements OnInit {

  usuario: any = null;
  rol = '';

  saldo: SaldoVacaciones | null = null;
  vacaciones: VacacionSolicitud[] = [];

  mensajeAlerta = '';
  tipoAlerta: 'exito' | 'error' = 'exito';
  cargando = false;

  filtroEstado = 'Todos';
  filtroDesde = '';
  filtroHasta = '';

  mostrarModalNueva = false;
  mostrarModalRevision = false;

  // Modal encima con el motivo exacto cuando no se puede guardar/editar
  mostrarModalMotivo = false;
  motivoBloqueo = '';

  solicitudSeleccionada: VacacionSolicitud | null = null;

  fechaInicio = '';
  fechaFin = '';
  motivo = '';

  observacion = '';

  constructor(
    private vacacionService: VacacionService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.authService.obtenerUsuarioActual().subscribe({
      next: usuario => {
        this.usuario = usuario;
        this.rol = usuario?.rol ?? '';

        this.cargarDatos();
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Error al obtener el usuario actual:', error);
        this.mostrarMensaje(
          'No fue posible cargar la información del usuario.',
          'error'
        );
        this.cdr.markForCheck();
      }
    });
  }

  get esEmpleado(): boolean {
    return this.rol === 'Empleado';
  }

  get esJefatura(): boolean {
    return this.rol === 'Jefatura';
  }

  get esRRHH(): boolean {
    return this.rol === 'RRHH';
  }

  get puedeCrear(): boolean {
    return this.esEmpleado || this.esJefatura || this.esRRHH;
  }

  get puedeResolver(): boolean {
    return this.esJefatura;
  }

  get misVacaciones(): VacacionSolicitud[] {
    return this.vacaciones.filter(v => this.esPropietario(v));
  }

  get vacacionesOtros(): VacacionSolicitud[] {
    return this.vacaciones.filter(v => !this.esPropietario(v));
  }

  cargarDatos(): void {
    this.cargarSaldo();
    this.cargarVacaciones();
  }

  cargarSaldo(): void {
    if (!this.usuario?.id) return;

    this.vacacionService.obtenerSaldo().subscribe({
      next: data => {
        this.saldo = data;
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Error al cargar el saldo:', error);
        this.mostrarMensaje(
          this.obtenerError(error, 'No fue posible cargar el saldo de vacaciones.'),
          'error'
        );
        this.cdr.markForCheck();
      }
    });
  }

  cargarVacaciones(): void {
    this.cargando = true;

    this.vacacionService.obtenerVacaciones(
      undefined,
      this.filtroEstado,
      this.filtroDesde,
      this.filtroHasta
    ).subscribe({
      next: data => {
        this.vacaciones = Array.isArray(data) ? data : [];
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Error al cargar las solicitudes:', error);
        this.vacaciones = [];
        this.cargando = false;

        this.mostrarMensaje(
          this.obtenerError(error, 'No fue posible cargar las solicitudes.'),
          'error'
        );

        this.cdr.markForCheck();
      }
    });
  }

  aplicarFiltros(): void {
    this.cargarVacaciones();
  }

  limpiarFiltros(): void {
    this.filtroEstado = 'Todos';
    this.filtroDesde = '';
    this.filtroHasta = '';
    this.cargarVacaciones();
  }

  abrirNuevaSolicitud(): void {
    this.solicitudSeleccionada = null;
    this.fechaInicio = '';
    this.fechaFin = '';
    this.motivo = '';
    this.mostrarModalMotivo = false;
    this.motivoBloqueo = '';
    this.mostrarModalNueva = true;
  }

  cerrarModalNueva(): void {
    this.mostrarModalNueva = false;
    this.solicitudSeleccionada = null;
  }

  abrirModalMotivo(motivo: string): void {
    this.motivoBloqueo = motivo;
    this.mostrarModalMotivo = true;
    this.cdr.markForCheck();
  }

  cerrarModalMotivo(): void {
    this.mostrarModalMotivo = false;
    this.motivoBloqueo = '';
    this.cdr.markForCheck();
  }

  private validarFechasSolicitud(): boolean {
    if (!this.fechaInicio || !this.fechaFin) {
      this.abrirModalMotivo(
        'No se puede guardar la solicitud porque debes indicar la fecha de inicio y la fecha de finalización.'
      );
      return false;
    }

    if (this.fechaFin < this.fechaInicio) {
      this.abrirModalMotivo(
        'No se puede guardar la solicitud porque la fecha final no puede ser anterior a la fecha inicial.'
      );
      return false;
    }

    return true;
  }

  guardarSolicitud(): void {
    if (!this.validarFechasSolicitud()) return;

    const solicitud: VacacionGuardar = {
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      motivo: this.motivo.trim() || null
    };

    this.vacacionService.crearSolicitud(solicitud).subscribe({
      next: () => {
        this.mostrarModalNueva = false;
        this.mostrarModalMotivo = false;
        this.mostrarMensaje('Solicitud de vacaciones creada correctamente.', 'exito');
        this.cargarDatos();
        this.cdr.markForCheck();
      },
      error: error => {
        this.abrirModalMotivo(
          this.obtenerError(
            error,
            'No fue posible crear la solicitud de vacaciones.'
          )
        );
      }
    });
  }

  abrirEdicion(solicitud: VacacionSolicitud): void {
    this.solicitudSeleccionada = solicitud;
    this.fechaInicio = solicitud.fechaInicio;
    this.fechaFin = solicitud.fechaFin;
    this.motivo = solicitud.motivo ?? '';
    this.mostrarModalMotivo = false;
    this.motivoBloqueo = '';
    this.mostrarModalNueva = true;
  }

  guardarEdicion(): void {
    if (!this.solicitudSeleccionada) return;
    if (!this.validarFechasSolicitud()) return;

    const solicitud: VacacionGuardar = {
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      motivo: this.motivo.trim() || null
    };

    this.vacacionService.actualizarSolicitud(
      this.solicitudSeleccionada.id,
      solicitud
    ).subscribe({
      next: () => {
        this.mostrarModalNueva = false;
        this.mostrarModalMotivo = false;
        this.solicitudSeleccionada = null;
        this.mostrarMensaje('Solicitud actualizada correctamente.', 'exito');
        this.cargarDatos();
        this.cdr.markForCheck();
      },
      error: error => {
        this.abrirModalMotivo(
          this.obtenerError(
            error,
            'No fue posible actualizar la solicitud de vacaciones.'
          )
        );
      }
    });
  }

  cancelarSolicitud(solicitud: VacacionSolicitud): void {
    const confirmar = confirm(
      '¿Está seguro de que desea cancelar esta solicitud?'
    );

    if (!confirmar) return;

    this.vacacionService.cancelarSolicitud(solicitud.id).subscribe({
      next: () => {
        this.mostrarMensaje('Solicitud cancelada correctamente.', 'exito');
        this.cargarDatos();
      },
      error: error => {
        this.mostrarMensaje(
          this.obtenerError(error, 'No fue posible cancelar la solicitud.'),
          'error'
        );
      }
    });
  }

  abrirRevision(solicitud: VacacionSolicitud): void {
    this.solicitudSeleccionada = solicitud;
    this.observacion = '';
    this.mostrarModalRevision = true;
  }

  cerrarModalRevision(): void {
    this.mostrarModalRevision = false;
    this.solicitudSeleccionada = null;
    this.observacion = '';
  }

  aprobarSolicitud(): void {
    if (!this.solicitudSeleccionada) return;

    this.vacacionService.aprobarSolicitud(
      this.solicitudSeleccionada.id,
      { observacion: this.observacion.trim() || undefined }
    ).subscribe({
      next: () => {
        this.mostrarMensaje('Solicitud aprobada correctamente.', 'exito');
        this.cerrarModalRevision();
        this.cargarDatos();
      },
      error: error => {
        this.mostrarMensaje(
          this.obtenerError(error, 'No fue posible aprobar la solicitud.'),
          'error'
        );
      }
    });
  }

  rechazarSolicitud(): void {
    if (!this.solicitudSeleccionada) return;

    if (!this.observacion.trim()) {
      this.mostrarMensaje(
        'Debe indicar una observación para rechazar la solicitud.',
        'error'
      );
      return;
    }

    this.vacacionService.rechazarSolicitud(
      this.solicitudSeleccionada.id,
      { observacion: this.observacion.trim() }
    ).subscribe({
      next: () => {
        this.mostrarMensaje('Solicitud rechazada correctamente.', 'exito');
        this.cerrarModalRevision();
        this.cargarDatos();
      },
      error: error => {
        this.mostrarMensaje(
          this.obtenerError(error, 'No fue posible rechazar la solicitud.'),
          'error'
        );
      }
    });
  }

  esPropietario(solicitud: VacacionSolicitud): boolean {
    return solicitud.usuarioId === this.usuario?.id;
  }

  puedeEditar(solicitud: VacacionSolicitud): boolean {
    return this.puedeCrear &&
      this.esPropietario(solicitud) &&
      solicitud.estado === 'Pendiente';
  }

  puedeCancelar(solicitud: VacacionSolicitud): boolean {
    return this.puedeCrear &&
      this.esPropietario(solicitud) &&
      solicitud.estado === 'Pendiente';
  }

  puedeAprobar(solicitud: VacacionSolicitud): boolean {
    return this.puedeResolver &&
      !this.esPropietario(solicitud) &&
      solicitud.estado === 'Pendiente';
  }

  mostrarMensaje(
    mensaje: string,
    tipo: 'exito' | 'error'
  ): void {
    this.mensajeAlerta = mensaje;
    this.tipoAlerta = tipo;
  }

  private obtenerError(error: any, mensajePredeterminado: string): string {
    return error?.error?.message ||
      error?.error?.mensaje ||
      error?.error?.title ||
      mensajePredeterminado;
  }

  get nombreRol(): string {
    if (this.esRRHH) return 'Recursos Humanos';
    if (this.esJefatura) return 'Jefatura';
    return 'Colaborador';
  }
}