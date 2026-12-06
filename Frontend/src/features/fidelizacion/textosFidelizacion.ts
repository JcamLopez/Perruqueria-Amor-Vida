import type { Campana, ProgresoCampana, TipoMeta } from '../../types/fidelizacion.types';
import { formatearFecha, formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';

// Cantidad en el idioma de la meta: pesos o número de compras.
export function formatearCantidadMeta(tipo: TipoMeta, valor: number): string {
  return tipo === 'MONTO' ? formatearCOP(valor) : String(valor);
}

export function textoMeta(campana: Pick<Campana, 'tipoMeta' | 'valorMeta'>): string {
  return campana.tipoMeta === 'MONTO'
    ? `Llegar a ${formatearCOP(campana.valorMeta)} en compras`
    : campana.valorMeta === 1
      ? 'Completar 1 compra'
      : `Completar ${campana.valorMeta} compras`;
}

export function textoVigenciaCampana(campana: Pick<Campana, 'periodicidad' | 'fechaInicio' | 'fechaFin'>): string {
  const { fechaInicio, fechaFin } = campana;
  if (fechaInicio && fechaFin) {
    return `Del ${formatearFechaCalendario(fechaInicio)} al ${formatearFechaCalendario(fechaFin)}`;
  }
  if (fechaInicio) {
    return campana.periodicidad === 'HISTORICO'
      ? `Cuenta desde el ${formatearFechaCalendario(fechaInicio)}`
      : `Desde el ${formatearFechaCalendario(fechaInicio)}`;
  }
  if (fechaFin) return `Hasta el ${formatearFechaCalendario(fechaFin)}`;
  return campana.periodicidad === 'HISTORICO' ? 'Sin vencimiento' : 'Sin fechas límite';
}

export function textoAvance(progreso: ProgresoCampana): string {
  const { tipoMeta } = progreso.campana;
  return `${formatearCantidadMeta(tipoMeta, progreso.acumulado)} de ${formatearCantidadMeta(tipoMeta, progreso.meta)}`;
}

export function textoFaltante(progreso: ProgresoCampana): string {
  const { tipoMeta } = progreso.campana;
  if (tipoMeta === 'MONTO') return `Le faltan ${formatearCOP(progreso.faltante)}`;
  return progreso.faltante === 1 ? 'Le falta 1 compra' : `Le faltan ${progreso.faltante} compras`;
}

// Periodo que se está midiendo, para que quien atiende sepa desde cuándo cuenta el avance.
export function textoPeriodoProgreso(progreso: ProgresoCampana): string {
  if (progreso.campana.periodicidad === 'HISTORICO') return 'Acumulado histórico';
  return `${formatearFecha(progreso.desde)} – ${formatearFecha(progreso.hasta)}`;
}
