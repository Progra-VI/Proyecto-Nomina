import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MiCuentaService, MiCuentaDto } from '../../core/services/mi-cuenta.service';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';

interface Aviso {
  texto: string;
  ok: boolean;
}

@Component({
  selector: 'app-mi-cuenta',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BotonDashboardComponent],
  templateUrl: './mi-cuenta.component.html',
  styleUrl: './mi-cuenta.component.css'
})

export class MiCuentaComponent implements OnInit {
  cuenta: MiCuentaDto | null = null;
  cargando = true;
  errorCarga = '';

  // Datos de contacto (editables)
  telefono = '';
  correoContacto = '';
  guardandoContacto = false;
  avisoContacto: Aviso | null = null;

  // Cambio de contraseña
  passwordActual = '';
  passwordNueva = '';
  passwordConfirmar = '';
  guardandoPassword = false;
  avisoPassword: Aviso | null = null;

  private readonly nombresDias = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

constructor(
  private miCuentaService: MiCuentaService,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit(): void {
    this.cargar();
  }

  get diasLaborales(): string {
    return (this.cuenta?.horario.diasLaborales ?? [])
      .map(d => this.nombresDias[d] ?? '')
      .filter(n => n)
      .join(', ');
  }

  get passwordsNoCoinciden(): boolean {
    return !!this.passwordConfirmar && this.passwordNueva !== this.passwordConfirmar;
  }

cargar(): void {
  this.cargando = true;
  this.errorCarga = '';

  console.log('1. Iniciando petición Mi Cuenta');

  this.miCuentaService.obtener().subscribe({
    next: cuenta => {
      console.log('2. Respuesta recibida:', cuenta);

      this.aplicar(cuenta);
      this.cdr.detectChanges();

      console.log('3. Cuenta aplicada:', this.cuenta);

      this.cargando = false;
      console.log('4. Cargando:', this.cargando);
    },
    error: err => {
      console.error('Error al cargar Mi Cuenta:', err);

      this.errorCarga = this.mensajeError(
        err,
        'No se pudo cargar tu información.'
      );

      this.cargando = false;
      
    }
  });
}

  guardarContacto(): void {
    this.guardandoContacto = true;
    this.avisoContacto = null;

    this.miCuentaService.actualizar({
      telefono: this.telefono,
      correoContacto: this.correoContacto
    }).subscribe({
      next: cuenta => {
        this.aplicar(cuenta);
        this.avisoContacto = { texto: 'Datos de contacto actualizados.', ok: true };
        this.guardandoContacto = false;
      },
      error: err => {
        this.avisoContacto = { texto: this.mensajeError(err, 'No se pudieron guardar los datos.'), ok: false };
        this.guardandoContacto = false;
      }
    });
  }

  cambiarPassword(form: NgForm): void {
    this.avisoPassword = null;

    if (this.passwordNueva !== this.passwordConfirmar) {
      this.avisoPassword = { texto: 'Las contraseñas nuevas no coinciden.', ok: false };
      return;
    }

    this.guardandoPassword = true;

    this.miCuentaService.cambiarPassword({
      passwordActual: this.passwordActual,
      passwordNueva: this.passwordNueva
    }).subscribe({
      next: () => {
        form.resetForm();
        this.passwordActual = '';
        this.passwordNueva = '';
        this.passwordConfirmar = '';
        this.avisoPassword = { texto: 'Contraseña actualizada correctamente.', ok: true };
        this.guardandoPassword = false;
      },
      error: err => {
        this.avisoPassword = { texto: this.mensajeError(err, 'No se pudo cambiar la contraseña.'), ok: false };
        this.guardandoPassword = false;
      }
    });
  }

  private aplicar(cuenta: MiCuentaDto): void {
    this.cuenta = cuenta;
    this.telefono = cuenta.telefono ?? '';
    this.correoContacto = cuenta.correoContacto ?? '';
  }

  // Errores de negocio: { mensaje }. Errores de validación de ASP.NET: { errors: { Campo: [msg] } }
  private mensajeError(err: any, porDefecto: string): string {
    const e = err?.error;
    if (e?.mensaje) return e.mensaje;

    if (e?.errors) {
      const primero = (Object.values(e.errors) as string[][]).flat()[0];
      if (primero) return primero;
    }

    return porDefecto;
  }
}