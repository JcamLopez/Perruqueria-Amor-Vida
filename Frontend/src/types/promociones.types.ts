export type TipoDescuento = 'PORCENTAJE' | 'PRECIO_FIJO' | 'DOS_POR_UNO';
export type AlcancePromocion = 'SERVICIO' | 'PAQUETE' | 'PRODUCTO' | 'GENERAL';
export type EstadoVigencia = 'VIGENTE' | 'PROGRAMADA' | 'VENCIDA';
export type FiltroVigencia = 'vigentes' | 'programadas' | 'vencidas';
export type OrdenPromociones = 'nombre' | 'fechaInicio' | 'fechaFin';

export interface ItemPromocion {
  id: number;
  nombre: string;
  precio: number;
  activo: boolean;
}

export interface Promocion {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipoDescuento: TipoDescuento;
  // null en las promociones 2x1.
  valor: number | null;
  aplicaA: AlcancePromocion;
  referenciaId: number | null;
  item: ItemPromocion | null;
  itemInactivo: boolean;
  // Días de calendario "AAAA-MM-DD".
  fechaInicio: string | null;
  fechaFin: string | null;
  estadoVigencia: EstadoVigencia;
  vigente: boolean;
  visiblePublico: boolean;
  activo: boolean;
}

export interface FiltrosPromociones {
  busqueda?: string;
  activo?: boolean;
  visiblePublico?: boolean;
  tipo?: TipoDescuento;
  vigencia?: FiltroVigencia;
  orden?: OrdenPromociones;
  direccion?: 'asc' | 'desc';
  pagina: number;
  porPagina: number;
}

export interface PromocionPayload {
  nombre: string;
  descripcion: string | null;
  tipoDescuento: TipoDescuento;
  valor: number | null;
  aplicaA: AlcancePromocion;
  referenciaId: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  activo: boolean;
  visiblePublico: boolean;
}
