import type { Especie } from './mascotas.types';
import type { AlcancePromocion, TipoDescuento } from './promociones.types';

export type EstadoOrden = 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO' | 'CANCELADO';
export type TipoItemOrden = 'SERVICIO' | 'PAQUETE';

export interface ServicioIncluido {
  id: number;
  nombre: string;
}

export interface PropietarioDeOrden {
  id: number;
  nombreCompleto: string;
  documento: string;
  telefono: string;
}

export interface MascotaDeOrden {
  id: number;
  nombre: string;
  especie: Especie;
  raza: string | null;
  esBravo: boolean;
  descripcion: string | null;
  activo: boolean;
  tieneConsentimiento: boolean;
  fotoUrl: string | null;
}

export type MascotaParaOrden = MascotaDeOrden & { propietario: PropietarioDeOrden };

export interface LineaCotizada {
  tipo: TipoItemOrden;
  referenciaId: number;
  descripcion: string;
  incluye: ServicioIncluido[];
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  descuento: number;
  total: number;
  promocionId: number | null;
  promocionDescripcion: string | null;
}

export type LineaOrden = LineaCotizada & { id: number };

export interface TotalesOrden {
  subtotal: number;
  descuentoTotal: number;
  total: number;
}

export interface Orden extends TotalesOrden {
  id: number;
  fechaAtencion: string;
  estado: EstadoOrden;
  editable: boolean;
  transiciones: EstadoOrden[];
  observaciones: string | null;
  // Foto opcional de la visita (privada) y si se puede cargar (no en órdenes canceladas).
  fotoUrl: string | null;
  admiteFoto: boolean;
  registradaPor: { id: number; nombreCompleto: string };
  cobrada: boolean;
  ventaId: number | null;
  mascota: MascotaDeOrden;
  propietario: PropietarioDeOrden;
  faltaConsentimiento: boolean;
  items: LineaOrden[];
}

export type Cotizacion = TotalesOrden & { items: LineaCotizada[] };

export interface CatalogoOrden {
  servicios: Array<{ id: number; nombre: string; precio: number }>;
  paquetes: Array<{ id: number; nombre: string; precio: number; servicios: ServicioIncluido[] }>;
  promociones: Array<{
    id: number;
    nombre: string;
    tipoDescuento: TipoDescuento;
    valor: number | null;
    aplicaA: AlcancePromocion;
    referenciaId: number | null;
    fechaFin: string | null;
  }>;
}

export interface ItemOrdenPayload {
  tipo: TipoItemOrden;
  id: number;
  cantidad: number;
  promocionId: number | null;
}

export interface OrdenPayload {
  fechaAtencion?: string;
  observaciones: string | null;
  items: ItemOrdenPayload[];
}

export type CrearOrdenPayload = OrdenPayload & { mascotaId: number; citaId?: number };

export interface CotizarPayload {
  ordenId?: number;
  fechaAtencion?: string;
  items: ItemOrdenPayload[];
}

export interface FiltrosOrdenes {
  busqueda?: string;
  estado?: EstadoOrden;
  desde?: string;
  hasta?: string;
  mascotaId?: number;
  propietarioId?: number;
  direccion: 'asc' | 'desc';
  pagina: number;
  porPagina: number;
}

export interface HistorialOrdenes {
  datos: Orden[];
  total: number;
  pagina: number;
  porPagina: number;
  resumen: { finalizadas: number; valorFinalizadas: number };
}

export type OrigenHistorial = 'mascotas' | 'propietarios';
