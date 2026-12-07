import type { DireccionOrden, OrdenServicios, Servicio, ServicioPayload } from './servicios.types';

// Comparación calculada por el Backend. Ahorro negativo = el paquete cuesta más que por separado.
export interface ComparativoPaquete {
  sumaIndividual: number;
  ahorro: number;
  porcentajeAhorro: number;
}

export interface Paquete extends Servicio {
  servicios: Servicio[];
  tieneServiciosInactivos: boolean;
  comparativo: ComparativoPaquete;
}

export interface FiltrosPaquetes {
  busqueda?: string;
  activo?: boolean;
  visiblePublico?: boolean;
  orden?: OrdenServicios;
  direccion?: DireccionOrden;
  pagina: number;
  porPagina: number;
}

export interface PaquetePayload extends ServicioPayload {
  servicioIds: number[];
}

export interface ResultadoSubidaImagenPaquete {
  reemplazada: boolean;
  paquete: Paquete;
}
