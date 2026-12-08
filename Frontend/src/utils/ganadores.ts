import type { CategoriaGanador } from '../types/ganadores.types';

export const INSIGNIA_GANADOR: Readonly<Record<CategoriaGanador, string>> = {
  SEMANAL: 'Ganador de la semana',
  MENSUAL: 'Ganador del mes',
  ANUAL: 'Ganador del año',
  RETO: 'Reto especial',
};
