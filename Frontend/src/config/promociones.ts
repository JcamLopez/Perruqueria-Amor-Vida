import type { AlcancePromocion, EstadoVigencia, TipoDescuento } from '../types/promociones.types';

// Etiquetas de los valores fijos del modelo de promociones.
export const TIPOS_DESCUENTO: Readonly<Record<TipoDescuento, string>> = {
  PORCENTAJE: 'Porcentaje de descuento',
  PRECIO_FIJO: 'Precio fijo promocional',
  DOS_POR_UNO: '2x1',
};

export const ALCANCES_PROMOCION: Readonly<Record<AlcancePromocion, string>> = {
  SERVICIO: 'Servicio',
  PAQUETE: 'Paquete',
  PRODUCTO: 'Producto',
  GENERAL: 'Todo el negocio',
};

export const ESTADOS_VIGENCIA: Readonly<Record<EstadoVigencia, string>> = {
  VIGENTE: 'Vigente',
  PROGRAMADA: 'Programada',
  VENCIDA: 'Vencida',
};
