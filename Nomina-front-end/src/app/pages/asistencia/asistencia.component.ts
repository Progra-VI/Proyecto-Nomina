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

  // Estado para Resumen Mensual, Planilla y PDF
  anioResumen = new Date().getFullYear();
  mesResumen = new Date().getMonth() + 1;
  usuarioResumenId = '';
  resumenActual: any | null = null;
  cargandoResumen = false;

  // Configura el nombre de planilla y la tarifa por hora base (si el backend no envía tarifa/monto)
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

  get empleadosDisponibles(): { usuarioId: string; nombreEmpleado: string }[] {
    const mapa = new Map<string, string>();
    for (const r of this.registros) {
      if (r.usuarioId && !mapa.has(r.usuarioId)) {
        mapa.set(r.usuarioId, r.nombreEmpleado || r.usuarioId);
      }
    }
    return Array.from(mapa.entries()).map(([usuarioId, nombreEmpleado]) => ({
      usuarioId,
      nombreEmpleado
    }));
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

  seleccionarPestana(vista: 'marcas' | 'resumen'): void {
    this.vistaActiva = vista;
    if (vista === 'resumen') {
      if (this.puedeVerTodos && this.registros.length === 0) {
        this.cargarDatos();
      }
      this.cargarResumen();
    }
    this.cdr.detectChanges();
  }

  cargarResumen(): void {
    this.cargandoResumen = true;
    this.mensajeAlerta = '';

    const objetivoId = this.puedeVerTodos
      ? (this.usuarioResumenId || undefined)
      : undefined;

    this.asistenciaService.resumen(objetivoId, this.anioResumen, this.mesResumen).subscribe({
      next: data => {
        this.resumenActual = data;
        this.resumenMensual = data ? [data] : [];
        this.cargandoResumen = false;
        this.cdr.detectChanges();
      },
      error: err => {
        this.resumenActual = null;
        this.resumenMensual = [];
        this.cargandoResumen = false;
        this.mensajeAlerta = err.error?.mensaje ?? 'No se pudo cargar el resumen mensual.';
        this.cdr.detectChanges();
      }
    });
  }

  nombreMes(mes: number): string {
    const meses = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ];
    return meses[(mes - 1 + 12) % 12] ?? 'MES';
  }

  obtenerTarifaHora(res: any): number {
    if (!res) return this.tarifaPorHora;
    const desdeApi = Number(
      res.tarifaHora ?? res.tarifaPorHora ?? res.pagoPorHora ?? res.salarioHora ?? 0
    );
    return desdeApi > 0 ? desdeApi : this.tarifaPorHora;
  }

  calcularMontoPagado(res: any): number {
    if (!res) return 0;
    const montoApi = Number(
      res.montoPagado ?? res.totalPagar ?? res.totalPagado ?? res.pagoTotal ?? NaN
    );
    if (!Number.isNaN(montoApi)) return Math.round(montoApi * 100) / 100;

    const horas = Number(res.horasTrabajadas ?? 0);
    const tarifa = this.obtenerTarifaHora(res);
    return Math.round(horas * tarifa * 100) / 100;
  }

  calcularTotalPuntos(res: any): number {
    if (!res) return 0;
    if (typeof res.totalPuntos === 'number') return res.totalPuntos;
    if (typeof res.puntos === 'number') return res.puntos;

    const dias = Number(res.diasLaborados ?? 0);
    const horas = Number(res.horasTrabajadas ?? 0);
    const tardias = Number(res.tardias ?? 0);
    return Math.max(0, Math.round(dias * 10 + horas * 2 - tardias * 5));
  }

  descargarResumenPdf(): void {
    const res = this.resumenActual;
    if (!res) {
      this.mensajeAlerta = 'Primero carga un resumen mensual para generar el PDF.';
      this.cdr.detectChanges();
      return;
    }

    const nombreEmpleado =
      res.nombreEmpleado ||
      this.empleadosDisponibles.find(e => e.usuarioId === this.usuarioResumenId)?.nombreEmpleado ||
      'Colaborador actual';

    const dias = Number(res.diasLaborados ?? 0);
    const horas = Number(res.horasTrabajadas ?? 0);
    const puntos = this.calcularTotalPuntos(res);
    const tarifa = this.obtenerTarifaHora(res);
    const totalPagado = this.calcularMontoPagado(res);
    const mesTexto = this.nombreMes(this.mesResumen);

    const lineas = [
      this.nombrePlanilla,
      `MES: ${mesTexto} ${this.anioResumen} (${String(this.mesResumen).padStart(2, '0')}/${this.anioResumen})`,
      '============================================================',
      `COLABORADOR : ${nombreEmpleado}`,
      '------------------------------------------------------------',
      'DETALLE DE ASISTENCIA',
      `  * Dias trabajados       : ${dias} dia(s)`,
      `  * Horas trabajadas      : ${horas} h`,
      `  * Tarifa por hora       : ${tarifa}`,
      '------------------------------------------------------------',
      'RESUMEN DE PUNTOS Y PAGO',
      `  * Pago (${horas} h x ${tarifa}) : ${totalPagado}`,
      `  * Acumulacion de puntos : ${puntos} pts`,
      '============================================================',
      `TOTAL PAGADO : ${totalPagado}   |   ACUMULACION DE PUNTOS : ${puntos} pts`
    ];

    const pdfBlob = this.crearPdfSimple(lineas);
    const url = URL.createObjectURL(pdfBlob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `boleta-asistencia-${nombreEmpleado.toLowerCase().replace(/\s+/g, '-')}-${this.anioResumen}-${String(this.mesResumen).padStart(2, '0')}.pdf`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  private escaparPdf(texto: string): string {
    return String(texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(') .replace(/\)/g, '\\)');
  }

  private crearPdfSimple(lineas: string[]): Blob {
    let streamTexto = 'BT\n/F1 12 Tf\n50 740 Td\n18 TL\n';
    for (const linea of lineas) {
      streamTexto += `(${this.escaparPdf(linea)}) Tj\nT*\n`;
    }
    streamTexto += 'ET\n';

    const objetos: string[] = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${streamTexto.length} >>\nstream\n${streamTexto}endstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];

    for (const obj of objetos) {
      offsets.push(pdf.length);
      pdf += obj;
    }

    const xrefInicio = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefInicio}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  marcar(tipo: 'entrada' | 'salida'): void {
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
        this.mensajeAlerta = err.error?.mensaje ?? 'No se pudo registrar la marca.';
        this.cdr.detectChanges();
      }
    });
  }

  abrirAjuste(reg: AsistenciaDto): void {
    if (!this.puedeAjustar(reg)) {
      this.mensajeAlerta = 'No puedes ajustar tus propios registros de asistencia.';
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