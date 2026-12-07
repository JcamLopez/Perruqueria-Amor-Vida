import type { EstadoProgreso } from '../../types/fidelizacion.types';
import type { Disponibilidad, ProgresoPublico, PromocionPublica } from '../../types/publico.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';

export const ETIQUETAS_DISPONIBILIDAD: Readonly<Record<Disponibilidad, string>> = {
  DISPONIBLE: 'Disponible',
  ULTIMAS_UNIDADES: 'Últimas unidades',
  AGOTADO: 'Agotado',
};

export const MENSAJES_ESTADO: Readonly<Record<EstadoProgreso, string>> = {
  EN_PROGRESO: 'En progreso',
  META_ALCANZADA: '¡Meta alcanzada! Reclama tu premio en tienda',
  REDIMIDO: 'Premio ya reclamado en este periodo',
};

export function beneficioPromocion(promocion: Pick<PromocionPublica, 'tipoDescuento' | 'valor'>): string {
  if (promocion.tipoDescuento === 'DOS_POR_UNO') return '2x1';
  if (promocion.tipoDescuento === 'PORCENTAJE') return `${(promocion.valor ?? 0).toLocaleString('es-CO')} % de descuento`;
  return `Precio especial ${formatearCOP(promocion.valor ?? 0)}`;
}

const cantidad = (progreso: ProgresoPublico, valor: number) =>
  progreso.tipoMeta === 'MONTO' ? formatearCOP(valor) : String(valor);

export function textoAvancePublico(progreso: ProgresoPublico): string {
  const unidad = progreso.tipoMeta === 'MONTO' ? '' : ' compras';
  return `Llevas ${cantidad(progreso, progreso.acumulado)} de ${cantidad(progreso, progreso.meta)}${unidad}`;
}

export function textoFaltantePublico(progreso: ProgresoPublico): string {
  if (progreso.tipoMeta === 'MONTO') return `Te faltan ${formatearCOP(progreso.faltante)}`;
  return progreso.faltante === 1 ? 'Te falta 1 compra' : `Te faltan ${progreso.faltante} compras`;
}

export function textoPeriodoPublico(progreso: ProgresoPublico): string {
  const desde = formatearFechaCalendario(progreso.periodoDesde);
  if (!progreso.periodoHasta) return `Acumulas desde el ${desde}, sin vencimiento`;
  if (progreso.periodoDesde === progreso.periodoHasta) return `Válido hoy, ${desde}`;
  return `Del ${desde} al ${formatearFechaCalendario(progreso.periodoHasta)}`;
}
