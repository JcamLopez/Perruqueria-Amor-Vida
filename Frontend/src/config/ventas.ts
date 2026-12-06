import type { MetodoPago, TipoItemVenta } from '../types/ventas.types';

export const ETIQUETAS_METODO_PAGO: Readonly<Record<MetodoPago, string>> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  TARJETA: 'Tarjeta',
  OTRO: 'Otro',
};

export const OPCIONES_METODO_PAGO = (Object.entries(ETIQUETAS_METODO_PAGO) as Array<[MetodoPago, string]>).map(
  ([valor, etiqueta]) => ({ valor, etiqueta }),
);

export const ETIQUETAS_TIPO_VENTA: Readonly<Record<TipoItemVenta, string>> = {
  SERVICIO: 'Servicio',
  PAQUETE: 'Paquete',
  PRODUCTO: 'Producto',
};

export const CLIENTE_MOSTRADOR = 'Cliente mostrador';

// Mismo límite por línea que valida el Backend.
export const CANTIDAD_MAXIMA_PRODUCTO = 999;
