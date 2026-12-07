import type { PeriodoDashboard, TipoAlertaInventario } from '../types/dashboard.types';

export const ETIQUETAS_PERIODO: Readonly<Record<PeriodoDashboard, string>> = {
  dia: 'Hoy',
  semana: 'Semana',
  mes: 'Mes',
  anio: 'Año',
  rango: 'Personalizado',
};

export const OPCIONES_PERIODO = (Object.entries(ETIQUETAS_PERIODO) as Array<[PeriodoDashboard, string]>).map(
  ([valor, etiqueta]) => ({ valor, etiqueta }),
);

// Máximo del rango personalizado (el Backend lo valida también).
export const RANGO_MAXIMO_ANIOS = 5;

export const ETIQUETAS_ALERTA: Readonly<
  Record<TipoAlertaInventario, { titulo: string; critica: boolean; ayuda: string }>
> = {
  sinStock: { titulo: 'Sin stock', critica: true, ayuda: 'Productos agotados' },
  stockBajo: { titulo: 'Stock bajo', critica: false, ayuda: 'En o por debajo del mínimo (incluye agotados)' },
  proximosAVencer: { titulo: 'Próximos a vencer', critica: false, ayuda: 'Vencen en los próximos 30 días' },
  vencidos: { titulo: 'Vencidos', critica: true, ayuda: 'Ya pasaron su fecha de vencimiento' },
};
