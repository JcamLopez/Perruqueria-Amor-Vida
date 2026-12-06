export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  totalProductos?: number;
}

export interface CategoriaPayload {
  nombre: string;
  descripcion: string | null;
}

export interface FiltrosCategorias {
  busqueda?: string;
  activo?: boolean;
  conConteo?: boolean;
  pagina: number;
  porPagina: number;
}

export interface AlertasProducto {
  sinStock: boolean;
  stockBajo: boolean;
  proximoAVencer: boolean;
  vencido: boolean;
}

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoriaId: number;
  categoria: { id: number; nombre: string; activo: boolean };
  precioVenta: number;
  stockActual: number;
  stockMinimo: number;
  fechaVencimiento: string | null;
  imagenUrl: string | null;
  visiblePublico: boolean;
  activo: boolean;
  alertas: AlertasProducto;
}

export interface ProductoPayload {
  nombre: string;
  categoriaId: number;
  descripcion: string | null;
  precioVenta: number;
  // Al editar se omite si no se cambió.
  stockActual?: number;
  stockMinimo: number;
  fechaVencimiento: string | null;
  activo: boolean;
  visiblePublico: boolean;
}

export type FiltroAlerta = 'sinStock' | 'stockBajo' | 'proximosAVencer' | 'vencidos';
export type OrdenProductos = 'nombre' | 'precio' | 'stock' | 'vencimiento';

export interface FiltrosProductos {
  busqueda?: string;
  categoriaId?: number;
  activo?: boolean;
  visiblePublico?: boolean;
  sinStock?: boolean;
  stockBajo?: boolean;
  proximosAVencer?: boolean;
  vencidos?: boolean;
  orden?: OrdenProductos;
  direccion?: 'asc' | 'desc';
  pagina: number;
  porPagina: number;
}
