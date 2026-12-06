import type { CatalogoOrden, Orden } from '../../types/ordenes.types';
import { formatearCOP } from '../../utils/moneda';

export function resumenBeneficio(promocion: CatalogoOrden['promociones'][number]): string {
  if (promocion.tipoDescuento === 'DOS_POR_UNO') return '2x1';
  if (promocion.tipoDescuento === 'PORCENTAJE') return `${promocion.valor ?? 0} % de descuento`;
  return `a ${formatearCOP(promocion.valor ?? 0)}`;
}

export function resumenItems(orden: Orden): string {
  return orden.items
    .map((item) => (item.cantidad > 1 ? `${item.descripcion} ×${item.cantidad}` : item.descripcion))
    .join(', ');
}
