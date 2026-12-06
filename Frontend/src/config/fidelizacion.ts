import type { AlcanceFidelizacion, EstadoCampana, Periodicidad, TipoMeta } from '../types/fidelizacion.types';

export const ETIQUETAS_TIPO_META: Readonly<Record<TipoMeta, string>> = {
  MONTO: 'Monto acumulado',
  CANTIDAD_COMPRAS: 'Cantidad de compras',
};

export const ETIQUETAS_PERIODICIDAD: Readonly<Record<Periodicidad, string>> = {
  DIA: 'Por día',
  SEMANA: 'Por semana',
  MES: 'Por mes',
  ANIO: 'Por año',
  RANGO: 'Rango de fechas',
  HISTORICO: 'Histórico (acumulativo)',
};

export const ETIQUETAS_ALCANCE_FIDELIZACION: Readonly<Record<AlcanceFidelizacion, string>> = {
  TODO: 'Servicios y productos',
  SERVICIOS: 'Solo servicios',
  PRODUCTOS: 'Solo productos',
};

export const ETIQUETAS_ESTADO_CAMPANA: Readonly<Record<EstadoCampana, string>> = {
  ACTIVA: 'Activa',
  PAUSADA: 'Pausada',
  PROGRAMADA: 'Programada',
  FINALIZADA: 'Finalizada',
};

export const OPCIONES_TIPO_META = Object.entries(ETIQUETAS_TIPO_META).map(([valor, etiqueta]) => ({ valor, etiqueta }));
export const OPCIONES_PERIODICIDAD = Object.entries(ETIQUETAS_PERIODICIDAD).map(([valor, etiqueta]) => ({
  valor,
  etiqueta,
}));
export const OPCIONES_ALCANCE_FIDELIZACION = Object.entries(ETIQUETAS_ALCANCE_FIDELIZACION).map(
  ([valor, etiqueta]) => ({ valor, etiqueta }),
);
export const OPCIONES_ESTADO_CAMPANA = [
  { valor: 'activa', etiqueta: 'Activas' },
  { valor: 'pausada', etiqueta: 'Pausadas' },
  { valor: 'programada', etiqueta: 'Programadas' },
  { valor: 'finalizada', etiqueta: 'Finalizadas' },
];
