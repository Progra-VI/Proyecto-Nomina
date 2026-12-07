export interface ParametroInfo {
  etiqueta: string;
  grupo: string;
  ayuda: string;
  unidad?: string;
  opciones?: { valor: number; texto: string }[];
}

export const PARAMETROS_INFO: Record<string, ParametroInfo> = {
  'planilla.periodos_por_mes': {
    etiqueta: 'Frecuencia de pago de la planilla',
    grupo: 'Planilla',
    ayuda: 'Define si la planilla se paga una vez al mes o cada quincena.',
    opciones: [
      { valor: 1, texto: 'Mensual' },
      { valor: 2, texto: 'Quincenal' }
    ]
  },
  'planilla.dias_por_mes': {
    etiqueta: 'Días por mes',
    grupo: 'Planilla',
    ayuda: 'Días que se usan como base para calcular el salario diario.',
    unidad: 'días'
  },
  'planilla.horas_por_dia': {
    etiqueta: 'Horas por día',
    grupo: 'Planilla',
    ayuda: 'Horas de una jornada completa.',
    unidad: 'horas'
  },
  'vacaciones.dias_por_periodo': {
    etiqueta: 'Días de vacaciones por período',
    grupo: 'Vacaciones',
    ayuda: 'Días de vacaciones acumulados por período.',
    unidad: 'días'
  },
  'vacaciones.semanas_por_periodo': {
    etiqueta: 'Semanas laboradas para acumular vacaciones',
    grupo: 'Vacaciones',
    ayuda: 'Semanas que debe laborar el empleado para acumular un período.',
    unidad: 'semanas'
  },
  'liquidacion.aguinaldo_meses': {
    etiqueta: 'Meses para el aguinaldo',
    grupo: 'Liquidación',
    ayuda: 'Cantidad de meses para el cálculo proporcional del aguinaldo en liquidaciones.',
    unidad: 'meses'
  },
  'liquidacion.cesantia_max_anios': {
    etiqueta: 'Años máximos de cesantía',
    grupo: 'Liquidación',
    ayuda: 'Cantidad máxima de años reconocidos para el cálculo del auxilio de cesantía.',
    unidad: 'años'
  }
};

export function infoParametro(clave: string): ParametroInfo {
  const [grupo = 'Otros'] = clave.split('.');
  return PARAMETROS_INFO[clave] ?? {
    etiqueta: clave.replace(/[._]/g, ' ').replace(/^./, c => c.toUpperCase()),
    grupo: grupo.charAt(0).toUpperCase() + grupo.slice(1),
    ayuda: ''
  };
}