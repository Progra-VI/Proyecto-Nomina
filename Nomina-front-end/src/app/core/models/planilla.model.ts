export type EstadoPlanilla = 'Borrador' | 'Calculada' | 'Aprobada' | 'Pagada';

export interface PlanillaCrearDto {
  anio: number;
  mes: number;
  quincena?: number | null;
}

export interface PlanillaRespuestaDto {
  id: string;
  anio: number;
  mes: number;
  quincena?: number | null;
  desde: string;
  hasta: string;
  estado: EstadoPlanilla;
  empleados: number;
  totalIngresos: number;
  totalDeducciones: number;
  totalNeto: number;
  fechaCalculo?: string | null;
}

export interface LineaCargaDto {
  nombre: string;
  porcentaje: number;
  monto: number;
}

export interface BoletaDto {
  id: string;
  planillaId: string;
  estadoPlanilla: EstadoPlanilla;
  anio: number;
  mes: number;
  quincena?: number | null;
  desde: string;
  hasta: string;
  usuarioId: string;
  nombreEmpleado: string;
  identificacion: string;
  departamento: string;
  puesto: string;
  salarioBase: number;
  diasLaborados: number;
  diasVacaciones: number;
  ausenciasInjustificadas: number;
  ausenciasJustificadas: number;
  horasExtra: number;
  ingresoSalario: number;
  ingresoVacaciones: number;
  ingresoHorasExtra: number;
  totalIngresos: number;
  deduccionAusencias: number;
  deduccionPermisos: number;
  cargasSociales: LineaCargaDto[];
  totalCargas: number;
  impuestoRenta: number;
  totalDeducciones: number;
  salarioNeto: number;
}

export interface PlanillaDetalleDto {
  planilla: PlanillaRespuestaDto;
  boletas: BoletaDto[];
}

export interface ReporteDepartamentoDto {
  departamentoId: string;
  departamento: string;
  empleados: number;
  totalIngresos: number;
  totalDeducciones: number;
  totalNeto: number;
}

export interface ReportePlanillaDto {
  planilla: PlanillaRespuestaDto;
  porDepartamento: ReporteDepartamentoDto[];
}