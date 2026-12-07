import type { MetodoPago } from './ventas.types';

export type PeriodoDashboard = 'dia' | 'semana' | 'mes' | 'anio' | 'rango';
export type Granularidad = 'hora' | 'dia' | 'mes';

export interface ParametrosResumen {
  periodo: PeriodoDashboard;
  desde?: string;
  hasta?: string;
}

export interface PuntoSerie {
  // "AAAA-MM-DDTHH", "AAAA-MM-DD" o "AAAA-MM" según la granularidad.
  clave: string;
  servicios: number;
  productos: number;
  total: number;
}

export interface ItemRanking {
  tipo: 'SERVICIO' | 'PAQUETE' | 'PRODUCTO';
  id: number;
  nombre: string;
  cantidad: number;
  ingresos: number;
}

export interface ResumenDashboard {
  periodo: PeriodoDashboard;
  desde: string;
  hasta: string;
  granularidad: Granularidad;
  kpis: {
    totalVendido: number;
    cantidadVentas: number;
    ticketPromedio: number;
    serviciosRealizados: number;
    ingresosServicios: number;
    ingresosProductos: number;
  };
  composicion: {
    servicios: { total: number; porcentaje: number };
    productos: { total: number; porcentaje: number };
  };
  metodosPago: Array<{ metodo: MetodoPago; total: number; ventas: number; porcentaje: number }>;
  serie: PuntoSerie[];
  topServicios: ItemRanking[];
  topProductos: ItemRanking[];
}

export type TipoAlertaInventario = 'sinStock' | 'stockBajo' | 'proximosAVencer' | 'vencidos';

export interface ProductoAlerta {
  id: number;
  nombre: string;
  categoria: string;
  stockActual: number;
  stockMinimo: number;
  fechaVencimiento: string | null;
}

export type AlertasInventario = { fecha: string } & Record<
  TipoAlertaInventario,
  { total: number; productos: ProductoAlerta[] }
>;
