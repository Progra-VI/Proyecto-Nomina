
import { Component, OnInit, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PermisoService } from '../../core/services/permiso.service';
import {
  PermisoSolicitud,
  PermisoGuardar,
  TipoPermiso
} from '../../core/models/permiso.model';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';
import { AuthService } from '../../core/services/auth.service';
import { SelectorHoraComponent } from '../../shared/components/selector-hora/selector-hora.component';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule, BotonDashboardComponent, SelectorHoraComponent],
  templateUrl: './permisos.component.html',
  styleUrl: './permisos.component.css'
})
export class PermisosComponent implements OnInit {

  permisos: PermisoSolicitud[] = [];
  mensajeAlerta = '';
  errorAlerta = '';
  tiposPermiso: TipoPermiso[] = [];
  cargandoTipos = false;

  filtroEmpleado = '';
  filtroEstado = 'Todos';
  filtroTipo = 'Todos';
  filtroDesde = '';
  filtroHasta = '';

  mostrarModalNueva = false;
  nuevoTipoPermisoId = '';
  nuevaFechaInicio = '';
  nuevaFechaFin = '';
  nuevaHoraInicio = '';
  nuevaHoraFin = '';  
  nuevoMotivo = '';

  horarioEmpleado: {
  horaEntrada: string;
  horaSalida: string;
  diasLaborales: number[];
  } | null = null;

  cargandoHorario = false;

  permisoRevision: PermisoSolicitud | null = null;
  obsJefatura = '';

  rolUsuario: string | null = null;

  get esRRHH(): boolean {
    return this.rolUsuario === 'RRHH';
  }

  get esJefatura(): boolean {
  return this.rolUsuario === 'Jefatura';
}

  constructor(private permisoService: PermisoService,  private authService: AuthService, private cdr: ChangeDetectorRef) {}

 usuarioActualId: string | null = null;

ngOnInit(): void {
  this.usuarioActualId = this.authService.obtenerUsuario()?.id ?? null;
  this.cargarTiposPermiso();
  this.cargarPermisos();
  this.cargarHorarioEmpleado();
}

  cargarTiposPermiso(): void {
    this.cargandoTipos = true;

    this.permisoService.obtenerTiposPermiso().subscribe({
      next: (data) => {
        this.tiposPermiso = data;
        this.cargandoTipos = false;
      },
      error: (error) => {
        console.error('Error al cargar tipos de permiso:', error);
        this.errorAlerta = 'No se pudo cargar el catálogo de permisos.';
        this.cargandoTipos = false;
      }
    });
  }

  cargarPermisos(): void {
    this.errorAlerta = '';
    this.mensajeAlerta = '';
    this.permisoService.obtenerPermisos(
      undefined,
      this.filtroEstado === 'Todos' ? undefined : this.filtroEstado,
      this.filtroTipo === 'Todos' ? undefined : this.filtroTipo,
      this.filtroDesde || undefined,
      this.filtroHasta || undefined
    ).subscribe({
      next: (data) => {
        console.log('Respuesta recibida:', data);
        console.log('Cantidad recibida:', data.length);

        this.permisos = data;
        this.cdr.detectChanges();

        console.log('Permisos asignados:', this.permisos.length);
      },
      error: (error) => {
        console.error('Error al cargar permisos:', error);
        this.errorAlerta = 'No se pudieron cargar las solicitudes.';
        this.cdr.detectChanges();
      }
    });
  ;
    
  const estado = this.filtroEstado === 'Todos'
    ? undefined
    : this.filtroEstado;

  const tipo = this.filtroTipo === 'Todos'
    ? undefined
    : this.filtroTipo;

  this.permisoService.obtenerPermisos(
    undefined,
    estado,
    tipo,
    this.filtroDesde || undefined,
    this.filtroHasta || undefined
  ).subscribe({
    next: (data) => {
      console.log('Respuesta recibida:', data);
      console.log('Cantidad recibida:', data.length);

      this.permisos = data;
      this.cdr.detectChanges();

      console.log('Permisos asignados:', this.permisos.length);
    },
  });
  }

  
  cargarHorarioEmpleado(): void {
  this.cargandoHorario = true;

  this.authService.obtenerUsuarioActual().subscribe({
    next: (usuario) => {
      this.horarioEmpleado = usuario.horario;
      this.rolUsuario = usuario.rol;
      this.cdr.detectChanges();
      this.usuarioActualId = usuario.id;
      this.cargandoHorario = false;
    },
    error: (error) => {
      console.error('Error al obtener horario:', error);
      this.errorAlerta = 'No se pudo obtener tu horario laboral.';
      this.cargandoHorario = false;
    }
  });
  }

  obtenerNombresDias(dias: number[]): string {
  const nombres = [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
    'Domingo'
  ];

  return dias
    .map(dia => nombres[dia - 1])
    .filter(Boolean)
    .join(', ');
  } 

  clasificarPermiso(id: string, conGoce: boolean): void {
    const confirmacion = conGoce
      ? '¿Clasificar este permiso como con goce de salario?'
      : '¿Clasificar este permiso como sin goce de salario? Se aplicará el rebajo correspondiente en planilla.';

    if (!confirm(confirmacion)) return;

    this.permisoService.clasificarGoce(id, conGoce).subscribe({
      next: () => {
        this.mensajeAlerta = 'Condición salarial clasificada correctamente.';
        this.errorAlerta = '';
        this.cargarPermisos();
      },
      error: (error) => {
        console.error('Error al clasificar permiso:', error);
        this.errorAlerta =
          error.error?.mensaje ||
          error.error?.message ||
          'No se pudo clasificar el permiso.';
      }
    });
  }

  abrirNuevaSolicitud(): void {
    const hoy = this.obtenerFechaLocal();

    this.nuevoTipoPermisoId = '';
    this.nuevaFechaInicio = hoy;
    this.nuevaFechaFin = hoy;
    this.nuevaHoraInicio = '';
  this.nuevaHoraFin = '';
    this.nuevoMotivo = '';
    this.mostrarModalNueva = true;
  }

  guardarSolicitud(): void {
    this.errorAlerta = '';


    const inicio = new Date(`${this.nuevaFechaInicio}T${this.nuevaHoraInicio}`);
const fin = new Date(`${this.nuevaFechaFin}T${this.nuevaHoraFin}`);

if (fin <= inicio) {
  this.errorAlerta = 'La fecha y hora de fin deben ser posteriores a las de inicio.';
  return;
}

    if (
      !this.nuevoTipoPermisoId ||
      !this.nuevaFechaInicio ||
      !this.nuevaFechaFin ||
      !this.nuevaHoraInicio ||
      !this.nuevaHoraFin ||
      !this.nuevoMotivo.trim()
    ) {
      this.errorAlerta = 'Completa todos los campos obligatorios.';
      return;
    }

      const payload: PermisoGuardar = {
      tipoPermisoId: this.nuevoTipoPermisoId,
      fechaInicio: this.nuevaFechaInicio,
      horaInicio: this.nuevaHoraInicio,
      fechaFin: this.nuevaFechaFin,
      horaFin: this.nuevaHoraFin,
      motivo: this.nuevoMotivo.trim()
    };

    this.permisoService.crearSolicitud(payload).subscribe({
      next: () => {
        this.mensajeAlerta = 'Solicitud creada exitosamente.';
        this.mostrarModalNueva = false;
        this.cargarPermisos();
      },
      error: (error) => {
        console.error('Error al crear permiso:', error);
        this.errorAlerta =
          error.error?.mensaje ||
          error.error?.message ||
          'No se pudo crear la solicitud.';
      }
    });
  }


 resolviendo = false;

resolver(aprobado: boolean): void {
  if (!this.permisoRevision || this.resolviendo) return;

  const observacion = this.obsJefatura.trim();

  if (!aprobado && !observacion) {
    this.errorAlerta = 'Debes indicar una observación para rechazar.';
    return;
  }

  const id = this.permisoRevision.id;
  this.resolviendo = true;
  this.errorAlerta = '';
  this.mensajeAlerta = '';

  const peticion = aprobado
    ? this.permisoService.aprobarSolicitud(id, observacion ? { observacion } : undefined)
    : this.permisoService.rechazarSolicitud(id, { observacion });

  peticion.subscribe({
    next: () => {
      this.mensajeAlerta = aprobado
        ? 'Solicitud aprobada exitosamente.'
        : 'Solicitud rechazada exitosamente.';
      this.permisoRevision = null;
      this.obsJefatura = '';
      this.resolviendo = false;
      this.cargarPermisos();
    },
    error: (error) => {
      console.error('Error al resolver permiso:', error);
      this.errorAlerta =
        error.error?.mensaje ||
        error.error?.message ||
        'No se pudo resolver la solicitud.';
      this.resolviendo = false;
      this.cdr.detectChanges();
    }
  });
}

  private obtenerFechaLocal(): string {
    const fecha = new Date();
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }
  
esPropia(p: PermisoSolicitud): boolean {
  return !!this.usuarioActualId &&
    p.usuarioId.toLowerCase() === this.usuarioActualId.toLowerCase();
}

  abrirRevision(permiso: PermisoSolicitud): void {
  if (this.esPropia(permiso)) {
    this.errorAlerta = 'No podés resolver tu propia solicitud.';
    return;
  }
  this.permisoRevision = permiso;
  this.obsJefatura = '';
  this.errorAlerta = '';
}

cerrarRevision(): void {
  this.permisoRevision = null;
  this.obsJefatura = '';
  this.errorAlerta = '';
}
}
