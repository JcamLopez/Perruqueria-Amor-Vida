export interface Servicio {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  // URL pública de la imagen (/uploads/catalogo/...) o null si no tiene.
  imagenUrl: string | null;
  // Tiempo que ocupa en la agenda de un trabajador.
  duracionMinutos: number;
  visiblePublico: boolean;
  activo: boolean;
}

export type OrdenServicios = 'nombre' | 'precio';
export type DireccionOrden = 'asc' | 'desc';

export interface FiltrosServicios {
  busqueda?: string;
  activo?: boolean;
  visiblePublico?: boolean;
  orden?: OrdenServicios;
  direccion?: DireccionOrden;
  pagina: number;
  porPagina: number;
}

export interface ServicioPayload {
  nombre: string;
  descripcion: string | null;
  precio: number;
  duracionMinutos: number;
  activo: boolean;
  visiblePublico: boolean;
}

export interface ResultadoSubidaImagenServicio {
  reemplazada: boolean;
  servicio: Servicio;
}
