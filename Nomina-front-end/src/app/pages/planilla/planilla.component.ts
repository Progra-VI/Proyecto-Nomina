import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanillaService } from '../../core/services/planilla.service';
import {
  PlanillaCrearDto,
  PlanillaRespuestaDto,
  PlanillaDetalleDto,
  ReportePlanillaDto
} from '../../core/models/planilla.model';

@Component({
  selector: 'app-planilla',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planilla.component.html'
})
export class PlanillaComponent implements OnInit {
  private service = inject(PlanillaService);
  private cdr = inject(ChangeDetectorRef);

  planillas: PlanillaRespuestaDto[] = [];
  detalleSeleccionado: PlanillaDetalleDto | null = null;
  reporteSeleccionado: ReportePlanillaDto | null = null;

  filtroAnio: number | null = new Date().getFullYear();
  cargando = false;
  mensaje = '';
  error = '';
  boletaAbierta: string | null = null;

  nuevaPlanilla: PlanillaCrearDto = {
    anio: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    quincena: new Date().getDate() <= 15 ? 1 : 2
  };

  toggleBoleta(id: string): void {
    this.boletaAbierta = this.boletaAbierta === id ? null : id;
  }

  ngOnInit(): void {
    this.cargarPlanillas();
  }

  cargarPlanillas(): void {
    this.cargando = true;
    this.error = '';

    this.service.listar(this.filtroAnio ?? undefined).subscribe({
      next: (data) => {
        this.planillas = data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudieron cargar las planillas.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  crearPlanilla(): void {
    this.limpiarAlertas();

    const payload: PlanillaCrearDto = {
      anio: Number(this.nuevaPlanilla.anio),
      mes: Number(this.nuevaPlanilla.mes),
      quincena: Number(this.nuevaPlanilla.quincena)
    };

    this.service.crear(payload).subscribe({
      next: () => {
        this.mensaje = 'Planilla creada en estado Borrador.';
        this.filtroAnio = payload.anio;
        this.cargarPlanillas();
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo crear la planilla.';
        this.cdr.detectChanges();
      }
    });
  }

  calcular(id: string): void {
    this.limpiarAlertas();
    this.service.calcular(id).subscribe({
      next: () => {
        this.mensaje = 'Planilla calculada correctamente.';
        this.cargarPlanillas();
        if (this.detalleSeleccionado?.planilla.id === id) this.verDetalle(id, false);
        if (this.reporteSeleccionado?.planilla.id === id) this.verReporte(id, false);
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo calcular la planilla.';
        this.cdr.detectChanges();
      }
    });
  }

  aprobar(id: string): void {
    this.limpiarAlertas();
    this.service.aprobar(id).subscribe({
      next: () => {
        this.mensaje = 'Planilla aprobada.';
        this.cargarPlanillas();
        if (this.detalleSeleccionado?.planilla.id === id) this.verDetalle(id, false);
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo aprobar la planilla.';
        this.cdr.detectChanges();
      }
    });
  }

  pagar(id: string): void {
    this.limpiarAlertas();
    this.service.pagar(id).subscribe({
      next: () => {
        this.mensaje = 'Planilla marcada como pagada.';
        this.cargarPlanillas();
        if (this.detalleSeleccionado?.planilla.id === id) this.verDetalle(id, false);
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo marcar como pagada.';
        this.cdr.detectChanges();
      }
    });
  }

  verDetalle(id: string, limpiar = true): void {
    if (limpiar) this.limpiarAlertas();
    this.reporteSeleccionado = null;
    this.boletaAbierta = null;

    this.service.obtenerDetalle(id).subscribe({
      next: (det) => {
        this.detalleSeleccionado = det;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo cargar el detalle de boletas.';
        this.cdr.detectChanges();
      }
    });
  }

  verReporte(id: string, limpiar = true): void {
    if (limpiar) this.limpiarAlertas();
    this.detalleSeleccionado = null;

    this.service.obtenerReporte(id).subscribe({
      next: (rep) => {
        this.reporteSeleccionado = rep;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err?.error?.mensaje || 'No se pudo cargar el reporte por departamento.';
        this.cdr.detectChanges();
      }
    });
  }

  descargarPdf(p: PlanillaRespuestaDto): void {
    this.limpiarAlertas();
    this.service.descargarBoletasPdf(p.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `planilla-${p.desde}-${p.hasta}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.error = 'No se pudo descargar el PDF (verifica que la planilla tenga boletas calculadas).';
        this.cdr.detectChanges();
      }
    });
  }

  private limpiarAlertas(): void {
    this.mensaje = '';
    this.error = '';
  }
}