import type { Promocion } from '../../types/promociones.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';

const formatoPorcentaje = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });

// "20 % de descuento", "Por $ 25.000" o "2x1".
export function textoBeneficio({ tipoDescuento, valor }: Pick<Promocion, 'tipoDescuento' | 'valor'>): string {
  if (tipoDescuento === 'DOS_POR_UNO') return '2x1';
  if (valor === null) return 'Sin valor';
  return tipoDescuento === 'PORCENTAJE'
    ? `${formatoPorcentaje.format(valor)} % de descuento`
    : `Por ${formatearCOP(valor)}`;
}

export function textoVigencia({ fechaInicio, fechaFin }: Pick<Promocion, 'fechaInicio' | 'fechaFin'>): string {
  const inicio = fechaInicio ? formatearFechaCalendario(fechaInicio) : null;
  const fin = fechaFin ? formatearFechaCalendario(fechaFin) : null;
  if (inicio && fin) return `Del ${inicio} al ${fin}`;
  if (inicio) return `Desde el ${inicio}, sin vencimiento`;
  if (fin) return `Hasta el ${fin}`;
  return 'Sin vencimiento';
}
