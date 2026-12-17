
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

  private readonly meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];


  fechaActual = '';
  horaActual = '';
  mensajeAlerta = '';
  vistaActiva: 'marcas' | 'resumen' = 'marcas';

empleadosDisponibles: { usuarioId: string; nombreEmpleado: string }[] = [];

  filtroEmpleado = '';
  filtroDepartamento = 'Todos';
  filtroFechaInicio = '';
  filtroFechaFin = '';

  registros: AsistenciaDto[] = [];
  resumenMensual: any[] = [];
  miRegistroHoy: AsistenciaDto | null = null;
misRegistros: AsistenciaDto[] = [];
registrosEquipo: AsistenciaDto[] = [];


  // Estado para Resumen Mensual, Planilla y PDF
  anioResumen = new Date().getFullYear();
  mesResumen = new Date().getMonth() + 1;
  usuarioResumenId = '';
  resumenActual: any | null = null;
  cargandoResumen = false;
  

  // Configuración de planilla
  nombrePlanilla = 'PLANILLA DE REMUNERACIONES / ASISTENCIA';
  tarifaPorHora = 2500;

  registroEditando: AsistenciaDto | null = null;
  editEntrada = '';
  editSalida = '';
  
  editJustificacion = '';

  

  rol = this.leerRol();
  usuarioActualId = this.leerUsuarioId();

  get esRRHH(): boolean { return this.rol === 'RRHH'; }
  get puedeVerTodos(): boolean { return this.rol === 'RRHH' || this.rol === 'Jefatura'; }

  get puedeMarcarEntrada(): boolean {
    return !this.miRegistroHoy?.horaEntrada;
  }

  get puedeMarcarSalida(): boolean {
    return !!this.miRegistroHoy?.horaEntrada && !this.miRegistroHoy?.horaSalida;
  }

  puedeAjustar(reg: AsistenciaDto): boolean {
  return this.esRRHH && reg.usuarioId !== this.usuarioActualId;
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
    ?? payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/nameidentifier']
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
    ? this.asistenciaService.listar(
        undefined,
        undefined,
        this.filtroFechaInicio,
        this.filtroFechaFin
      )
    : this.asistenciaService.miHistorial(
        this.filtroFechaInicio,
        this.filtroFechaFin
      );

  peticion.subscribe({
    next: data => {
      this.registros = data;

      this.misRegistros = this.puedeVerTodos
        ? data.filter(r => r.usuarioId === this.usuarioActualId)
        : data;

      this.registrosEquipo = this.puedeVerTodos
        ? data.filter(r => r.usuarioId !== this.usuarioActualId)
        : [];

      console.log('Usuario actual:', this.usuarioActualId);
      console.log('Registros recibidos:', data);
      console.log('Mis registros:', this.misRegistros);
      console.log('Registros del equipo:', this.registrosEquipo);

      this.cdr.detectChanges();
    },
    error: err => {
      console.error('Error al cargar asistencia:', err);
      this.mensajeAlerta =
        err.error?.mensaje ?? 'No se pudieron cargar los registros.';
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
      this.mensajeAlerta =
        err.error?.mensaje ?? 'No se pudo guardar el ajuste.';
      this.cdr.detectChanges();
    }
  });
}
 
  nombreMes(mes: number): string {
    return this.meses[Number(mes) - 1] ?? '';
  }

  seleccionarPestana(vista: 'marcas' | 'resumen'): void {
    this.vistaActiva = vista;
    if (vista === 'resumen') {
      if (this.puedeVerTodos) this.cargarEmpleadosDisponibles();
      this.cargarResumen();
    }
  }

  private cargarEmpleadosDisponibles(): void {
    this.asistenciaService.listar().subscribe({
      next: (data) => {
        const mapa = new Map<string, string>();
        data.forEach(r => mapa.set(r.usuarioId, r.nombreEmpleado));
        this.empleadosDisponibles = Array.from(mapa, ([usuarioId, nombreEmpleado]) => ({ usuarioId, nombreEmpleado }));
        this.cdr.detectChanges();
      }
    });
  }

 cargarResumen(): void {
  this.cargandoResumen = true;

  this.asistenciaService
    .resumen(
      this.usuarioResumenId || undefined,
      Number(this.anioResumen),
      Number(this.mesResumen)
    )
    .subscribe({
      next: (data) => {
        this.resumenMensual = data;
        this.resumenActual = data[0] ?? null;
        this.cargandoResumen = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.resumenActual = null;
        this.resumenMensual = [];
        this.cargandoResumen = false;
        this.mensajeAlerta =
          err.error?.mensaje ?? `No se pudo cargar el resumen (status ${err.status}).`;
        this.cdr.detectChanges();
      }
    });
}
  calcularMontoPagado(res: any): string {
    const monto = res?.totalPagado ?? res?.montoPagado ?? ((res?.horasTrabajadas ?? 0) * this.tarifaPorHora);
    return '₡' + Number(monto).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  calcularTotalPuntos(res: any): number {
    return res?.puntos ?? res?.totalPuntos ?? 0;
  }

  descargarResumenPdf(): void {
    if (!this.resumenActual) return;

    const r = this.resumenActual;
    const ventana = window.open('', '_blank', 'width=800,height=600');
    if (!ventana) {
      this.mensajeAlerta = 'El navegador bloqueó la ventana del PDF. Permite las ventanas emergentes e inténtalo de nuevo.';
      return;
    }

    ventana.document.write(`
      <html><head><title>Resumen de asistencia</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#1e293b}
      h2{margin:0 0 4px}.fila{display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding:6px 0}</style>
      </head><body>
        <h2>${this.nombrePlanilla}</h2>
        <p>${this.nombreMes(this.mesResumen)} ${this.anioResumen}</p>
        <div class="fila"><span>Días trabajados</span><strong>${r.diasLaborados ?? 0}</strong></div>
        <div class="fila"><span>Horas trabajadas</span><strong>${r.horasTrabajadas ?? 0} h</strong></div>
        <div class="fila"><span>Tardías</span><strong>${r.tardias ?? 0}</strong></div>
        <div class="fila"><span>Ausencias injustificadas</span><strong>${r.ausenciasInjustificadas ?? 0}</strong></div>
        <div class="fila"><span>Total pagado</span><strong>${this.calcularMontoPagado(r)}</strong></div>
      </body></html>`);
    ventana.document.close();
    ventana.focus();
    ventana.print();
  }
}