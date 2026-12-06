import type { EstadoOrden, TipoItemOrden } from '../types/ordenes.types';

export const ETIQUETAS_ESTADO_ORDEN: Record<EstadoOrden, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
};

// Texto del botón que lleva una orden a cada estado.
export const ACCIONES_ESTADO_ORDEN: Record<Exclude<EstadoOrden, 'PENDIENTE'>, string> = {
  EN_PROCESO: 'Iniciar atención',
  FINALIZADO: 'Finalizar',
  CANCELADO: 'Cancelar orden',
};

export const ETIQUETAS_TIPO_ITEM: Record<TipoItemOrden, string> = { SERVICIO: 'Servicio', PAQUETE: 'Paquete' };

export const CANTIDAD_MAXIMA = 10;

export function estaAbierta(estado: EstadoOrden): boolean {
  return estado === 'PENDIENTE' || estado === 'EN_PROCESO';
}
