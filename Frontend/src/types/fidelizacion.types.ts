import type { ResultadoPaginado } from './api.types';

export type TipoMeta = 'MONTO' | 'CANTIDAD_COMPRAS';
export type Periodicidad = 'DIA' | 'SEMANA' | 'MES' | 'ANIO' | 'RANGO' | 'HISTORICO';
export type AlcanceFidelizacion = 'TODO' | 'SERVICIOS' | 'PRODUCTOS';
export type EstadoCampana = 'ACTIVA' | 'PAUSADA' | 'PROGRAMADA' | 'FINALIZADA';
export type EstadoProgreso = 'EN_PROGRESO' | 'META_ALCANZADA' | 'REDIMIDO';

export interface Campana {
  id: number;
  titulo: string;
  descripcion: string;
  tipoMeta: TipoMeta;
  valorMeta: number;
  periodicidad: Periodicidad;
  fechaInicio: string | null;
  fechaFin: string | null;
  alcance: AlcanceFidelizacion;
  recompensa: string;
  visiblePublico: boolean;
  activo: boolean;
  estado: EstadoCampana;
  creadoEn: string;
  totalRedenciones: number;
}

export interface CampanaPayload {
  titulo: string;
  descripcion: string;
  tipoMeta: TipoMeta;
  valorMeta: number;
  periodicidad: Periodicidad;
  fechaInicio: string | null;
  fechaFin: string | null;
  alcance: AlcanceFidelizacion;
  recompensaDescripcion: string;
  visiblePublico: boolean;
  activo: boolean;
}

export interface FiltrosCampanas {
  busqueda?: string;
  estado?: 'activa' | 'pausada' | 'programada' | 'finalizada';
  tipoMeta?: TipoMeta;
  periodicidad?: Periodicidad;
  alcance?: AlcanceFidelizacion;
  visiblePublico?: boolean;
  pagina: number;
  porPagina: number;
}

export interface ProgresoCampana {
  campana: Pick<
    Campana,
    'id' | 'titulo' | 'descripcion' | 'tipoMeta' | 'periodicidad' | 'alcance' | 'recompensa' | 'visiblePublico'
  >;
  acumulado: number;
  meta: number;
  faltante: number;
  porcentaje: number;
  estado: EstadoProgreso;
  periodoClave: string;
  premiosPendientes: number;
  premiosEntregados: number;
  desde: string;
  hasta: string;
}

export interface ProgresoPropietario {
  propietario: { id: number; nombreCompleto: string; documento: string; activo: boolean };
  campanas: ProgresoCampana[];
}

export interface PropietarioFidelizacion {
  id: number;
  nombreCompleto: string;
  documento: string;
  activo: boolean;
}

export interface Redencion {
  id: number;
  fechaRedencion: string;
  periodoClave: string;
  campana: { id: number; titulo: string; recompensa: string };
  propietario: { id: number; nombreCompleto: string; documento: string };
  entregadoPor: { id: number; nombreCompleto: string };
}

export interface FiltrosRedenciones {
  campanaId?: number;
  propietarioId?: number;
  desde?: string;
  hasta?: string;
  pagina: number;
  porPagina: number;
}

export type ResultadoRedenciones = ResultadoPaginado<Redencion>;
