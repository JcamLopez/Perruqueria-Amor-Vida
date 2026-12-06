import type { ResultadoPaginado } from './api.types';
import type { AlertasProducto } from './inventario.types';
import type { ServicioIncluido, TotalesOrden } from './ordenes.types';
import type { TipoDescuento } from './promociones.types';

export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';
export type TipoItemVenta = 'SERVICIO' | 'PAQUETE' | 'PRODUCTO';
export type TipoCliente = 'propietario' | 'mostrador';

export interface PropietarioDeVenta {
  id: number;
  nombreCompleto: string;
  documento: string;
  telefono: string;
  activo: boolean;
}

export interface LineaVentaCotizada {
  tipo: TipoItemVenta;
  referenciaId: number;
  descripcion: string;
  incluye: ServicioIncluido[];
  // Mascota atendida (solo en líneas que vienen de una orden).
  mascota: { id: number; nombre: string } | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  descuento: number;
  total: number;
  promocionId: number | null;
  promocionDescripcion: string | null;
}

export type LineaVenta = LineaVentaCotizada & { id: number };

export interface Venta extends TotalesOrden {
  id: number;
  fechaVenta: string;
  metodoPago: MetodoPago;
  notas: string | null;
  // null = "Cliente mostrador".
  propietario: PropietarioDeVenta | null;
  registradaPor: { id: number; nombreCompleto: string };
  ordenIds: number[];
  items: LineaVenta[];
}

export type CotizacionVenta = TotalesOrden & {
  propietario: PropietarioDeVenta | null;
  ordenIds: number[];
  items: LineaVentaCotizada[];
};

export interface PropietarioParaVenta {
  id: number;
  nombreCompleto: string;
  documento: string;
  activo: boolean;
  ordenesPorCobrar: number;
}

export interface ProductoParaVenta {
  id: number;
  nombre: string;
  categoria: string;
  precioVenta: number;
  stockActual: number;
  fechaVencimiento: string | null;
  imagenUrl: string | null;
  alertas: AlertasProducto;
  promociones: Array<{ id: number; nombre: string; tipoDescuento: TipoDescuento; valor: number | null }>;
}

export interface ContenidoVentaPayload {
  propietarioId: number | null;
  ordenIds: number[];
  productos: Array<{ productoId: number; cantidad: number; promocionId: number | null }>;
}

export type CrearVentaPayload = ContenidoVentaPayload & {
  metodoPago: MetodoPago;
  notas: string | null;
  totalEsperado: number;
};

export interface FiltrosVentas {
  busqueda?: string;
  desde?: string;
  hasta?: string;
  metodoPago?: MetodoPago;
  cliente?: TipoCliente;
  propietarioId?: number;
  direccion: 'asc' | 'desc';
  pagina: number;
  porPagina: number;
}

export type ComprasPropietario = ResultadoPaginado<Venta> & {
  resumen: { compras: number; totalPagado: number };
};
