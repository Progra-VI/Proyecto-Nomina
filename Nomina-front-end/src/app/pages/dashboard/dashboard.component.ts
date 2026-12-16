import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { MiCuentaService, MiCuentaDto } from '../../core/services/mi-cuenta.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  usuario: any;
  mostrarModal: boolean = false;

  cuenta: MiCuentaDto | null = null;
  cargandoCuenta = false;
  errorCuenta = '';

  // Modal 1: Actualizar contraseña
  modalPasswordAbierto = false;
  passwordActual = '';
  passwordNueva = '';
  passwordConfirmar = '';
  guardandoPassword = false;
  errorPassword = '';

  // Modal 2: Actualizar datos
  modalDatosAbierto = false;
  telefono = '';
  correoContacto = '';
  guardandoContacto = false;
  errorDatos = '';

  // Modal 3: Confirmación con check arriba y autocierre a los 5 segundos
  modalExitoAbierto = false;
  mensajeModalExito = 'Datos actualizados correctamente';
  private timerExito?: ReturnType<typeof setTimeout>;

  private readonly nombresDias = [
    '', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'
  ];

  constructor(
    private authService: AuthService,
    private miCuentaService: MiCuentaService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.usuario = this.authService.obtenerUsuario();

    this.mostrarModal =
      sessionStorage.getItem('mostrarBienvenida') === 'true';

    if (this.mostrarModal) {
      sessionStorage.removeItem('mostrarBienvenida');
    }
  }

  ngOnInit(): void {
    this.cargarCuenta();
  }

  ngOnDestroy(): void {
    this.limpiarTimerExito();
  }

  get diasLaborales(): string {
    return (this.cuenta?.horario?.diasLaborales ?? [])
      .map(d => this.nombresDias[d] ?? '')
      .filter(n => n)
      .join(', ');
  }

  get passwordsNoCoinciden(): boolean {
    return !!this.passwordConfirmar && this.passwordNueva !== this.passwordConfirmar;
  }

  cargarCuenta(): void {
    this.cargandoCuenta = true;
    this.errorCuenta = '';

    this.miCuentaService.obtener().subscribe({
      next: data => {
        this.aplicarCuenta(data);
        this.cargandoCuenta = false;
        this.cdr.detectChanges();
      },
      error: err => {
        this.errorCuenta = this.mensajeError(err, 'No se pudo cargar tu información.');
        this.cargandoCuenta = false;
        this.cdr.detectChanges();
      }
    });
  }

  private aplicarCuenta(data: MiCuentaDto): void {
    this.cuenta = data;
    this.telefono = data.telefono ?? '';
    this.correoContacto = data.correoContacto ?? '';
  }

  tieneRol(roles: string[]): boolean {
    return roles.includes(this.usuario?.rol || '');
  }

  cerrarModal(): void {
    this.mostrarModal = false;
  }

  salir(): void {
    this.authService.cerrarSesion();
    this.router.navigate(['/login']);
  }

  private limpiarTimerExito(): void {
    if (this.timerExito) {
      clearTimeout(this.timerExito);
      this.timerExito = undefined;
    }
  }

  private abrirModalExito(mensaje = 'Datos actualizados correctamente'): void {
    this.limpiarTimerExito();
    this.mensajeModalExito = mensaje;
    this.modalExitoAbierto = true;
    this.cdr.detectChanges();

    this.timerExito = setTimeout(() => {
      this.cerrarModalExito();
    }, 5000);
  }

  cerrarModalExito(): void {
    this.limpiarTimerExito();
    this.modalExitoAbierto = false;
    this.cdr.detectChanges();
  }

  // --- MODAL ACTUALIZAR CONTRASEÑA ---
  abrirModalPassword(): void {
    this.errorPassword = '';
    this.passwordActual = '';
    this.passwordNueva = '';
    this.passwordConfirmar = '';
    this.guardandoPassword = false;
    this.modalPasswordAbierto = true;
    this.cdr.detectChanges();
  }

  cerrarModalPassword(): void {
    this.modalPasswordAbierto = false;
    this.errorPassword = '';
    this.guardandoPassword = false;
    this.cdr.detectChanges();
  }

  guardarPassword(form: NgForm): void {
    this.errorPassword = '';

    if (form.invalid) {
      this.errorPassword = 'Completa todos los campos (la contraseña nueva debe tener al menos 8 caracteres).';
      return;
    }

    if (this.passwordNueva !== this.passwordConfirmar) {
      this.errorPassword = 'Las contraseñas nuevas no coinciden.';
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
        this.guardandoPassword = false;
        this.modalPasswordAbierto = false;
        this.abrirModalExito('Datos actualizados correctamente');
      },
      error: err => {
        this.errorPassword = this.mensajeError(err, 'No se pudo actualizar la contraseña.');
        this.guardandoPassword = false;
        this.cdr.detectChanges();
      }
    });
  }

  // --- MODAL ACTUALIZAR DATOS ---
  abrirModalDatos(): void {
    this.errorDatos = '';
    this.telefono = this.cuenta?.telefono ?? '';
    this.correoContacto = this.cuenta?.correoContacto ?? '';
    this.guardandoContacto = false;
    this.modalDatosAbierto = true;
    this.cdr.detectChanges();
  }

  cerrarModalDatos(): void {
    this.modalDatosAbierto = false;
    this.errorDatos = '';
    this.guardandoContacto = false;
    this.cdr.detectChanges();
  }

  guardarDatos(form: NgForm): void {
    this.errorDatos = '';

    if (form.invalid) {
      this.errorDatos = 'Revisa el teléfono o el correo de contacto ingresados.';
      return;
    }

    this.guardandoContacto = true;

    this.miCuentaService.actualizar({
      telefono: this.telefono,
      correoContacto: this.correoContacto
    }).subscribe({
      next: data => {
        this.aplicarCuenta(data);
        this.guardandoContacto = false;
        this.modalDatosAbierto = false;
        this.abrirModalExito('Datos actualizados correctamente');
      },
      error: err => {
        this.errorDatos = this.mensajeError(err, 'No se pudieron actualizar los datos.');
        this.guardandoContacto = false;
        this.cdr.detectChanges();
      }
    });
  }

  private mensajeError(err: any, porDefecto: string): string {
    const e = err?.error;
    if (e?.mensaje) return String(e.mensaje);

    if (e?.errors) {
      const primero = (Object.values(e.errors) as unknown[]).flat()[0];
      if (primero) return String(primero);
    }

    return porDefecto;
  }
}