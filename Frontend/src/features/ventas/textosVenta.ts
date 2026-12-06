import { CLIENTE_MOSTRADOR } from '../../config/ventas';
import type { ProductoParaVenta, Venta } from '../../types/ventas.types';
import { formatearCOP } from '../../utils/moneda';

export function numeroVenta(id: number): string {
  return `N.º ${String(id).padStart(6, '0')}`;
}

export function nombreCliente(venta: Pick<Venta, 'propietario'>): string {
  return venta.propietario?.nombreCompleto ?? CLIENTE_MOSTRADOR;
}

export function resumenItemsVenta(venta: Venta): string {
  return venta.items
    .map((item) => (item.cantidad > 1 ? `${item.descripcion} ×${item.cantidad}` : item.descripcion))
    .join(', ');
}

export function textoPromocionProducto(promocion: ProductoParaVenta['promociones'][number]): string {
  if (promocion.tipoDescuento === 'DOS_POR_UNO') return `${promocion.nombre} · 2x1`;
  if (promocion.tipoDescuento === 'PORCENTAJE') return `${promocion.nombre} · ${promocion.valor ?? 0} % de descuento`;
  return `${promocion.nombre} · a ${formatearCOP(promocion.valor ?? 0)} c/u`;
}
