import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BoletaService } from '../../core/services/boleta.service';
import { BoletaDto } from '../../core/models/planilla.model';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';

@Component({
  selector: 'app-mis-boletas',
  standalone: true,
  imports: [CommonModule, BotonDashboardComponent],
  templateUrl: './mis-boletas.component.html'
})
export class MisBoletasComponent implements OnInit {
  private service = inject(BoletaService);
  private cdr = inject(ChangeDetectorRef);

  boletas: BoletaDto[] = [];
  seleccionada: BoletaDto | null = null;
  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargando = true;

    this.service.mias().subscribe({
      next: (data) => {
  this.boletas = data;
  this.cargando = false;
  this.cdr.detectChanges();
},
error: (err) => {
  this.error = err?.error?.mensaje || `No se pudieron cargar tus boletas (status ${err.status}).`;
  this.cargando = false;
  this.cdr.detectChanges();
}
    });
  }

  abrir(b: BoletaDto): void {
    this.seleccionada = this.seleccionada?.id === b.id ? null : b;
  }

  descargarPdf(b: BoletaDto): void {
    this.error = '';

    this.service.descargarPdf(b.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `boleta-${b.identificacion}-${b.desde}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => (this.error = 'No se pudo descargar el PDF de la boleta.')
    });
  }
}