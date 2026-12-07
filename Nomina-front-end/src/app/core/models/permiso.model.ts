export interface PermisoSolicitud {
  id: string;
  usuarioId: string;
  nombreEmpleado: string;
  tipoPermisoId: string;
  tipoPermiso: string;
  fechaInicio: string;
  horaInicio: string;
  fechaFin: string;
  horaFin: string;
  motivo: string;
  conGoce: boolean | null;
  goceSalarialDefinido: boolean;
  responsableGoceSalarialId: string | null;
  fechaDefinicionGoce: string | null;
  estado: 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Cancelada';
  aprobadorId: string | null;
  aprobadorNombre: string | null;
  observacion: string | null;
  fechaResolucion: string | null;
}
export interface PermisoGuardar {
  tipoPermisoId: string;
  fechaInicio: string;
  horaInicio: string;
  fechaFin: string;
  horaFin: string;
  motivo: string;
}

export interface TipoPermiso {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export interface ResolverPermiso {
  observacion?: string;      // opcional al aprobar
}

export interface RechazarPermiso {
  observacion: string;       // obligatoria al rechazar
}