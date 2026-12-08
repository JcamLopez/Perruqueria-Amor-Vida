import type { GanadorPublico } from './ganadores.types';
import type { PublicacionPublica } from './galeria.types';
import type { AlcanceFidelizacion, EstadoProgreso, Periodicidad, TipoMeta } from './fidelizacion.types';
import type { Negocio } from './negocio.types';
import type { AlcancePromocion, TipoDescuento } from './promociones.types';

export interface PromocionDeItem {
  nombre: string;
  tipoDescuento: TipoDescuento;
  // null cuando la promoción no cambia el precio de una unidad (2x1).
  precioPromocional: number | null;
}

export interface ItemPublico {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagenUrl: string | null;
  // Tiempo de agenda (para calcular horas libres).
  duracionMinutos: number;
  promocion: PromocionDeItem | null;
}

export type PaquetePublico = ItemPublico & { servicios: string[] };

export type Disponibilidad = 'DISPONIBLE' | 'ULTIMAS_UNIDADES' | 'AGOTADO';

export type ProductoPublico = ItemPublico & {
  categoriaId: number;
  categoria: string;
  disponibilidad: Disponibilidad;
};

export interface PromocionPublica {
  id: number;
  nombre: string;
  descripcion: string | null;
  tipoDescuento: TipoDescuento;
  valor: number | null;
  aplicaA: AlcancePromocion;
  itemNombre: string | null;
  fechaFin: string | null;
}

export interface CampanaPublica {
  id: number;
  titulo: string;
  descripcion: string;
  recompensa: string;
  tipoMeta: TipoMeta;
  valorMeta: number;
  periodicidad: Periodicidad;
  alcance: AlcanceFidelizacion;
  fechaInicio: string | null;
  fechaFin: string | null;
}

export interface CatalogoPublico {
  negocio: Negocio;
  servicios: ItemPublico[];
  paquetes: PaquetePublico[];
  promociones: PromocionPublica[];
  campanas: CampanaPublica[];
  categorias: Array<{ id: number; nombre: string }>;
  productos: ProductoPublico[];
  galeria: PublicacionPublica[];
  ganadores: GanadorPublico[];
}

export interface ProgresoPublico {
  id: number;
  titulo: string;
  recompensa: string;
  tipoMeta: TipoMeta;
  periodicidad: Periodicidad;
  acumulado: number;
  meta: number;
  faltante: number;
  porcentaje: number;
  estado: EstadoProgreso;
  periodoDesde: string;
  periodoHasta: string | null;
}

export type ResultadoConsulta =
  | { encontrado: false; mensaje: string }
  | { encontrado: true; nombre: string; campanas: ProgresoPublico[] };
