import type { Especie, Temperamento } from '../types/mascotas.types';

// Etiquetas visibles de los enums fijos del esquema (Prisma), no de datos administrables.
export const ETIQUETAS_ESPECIE: Record<Especie, string> = { PERRO: 'Perro', GATO: 'Gato' };

export const ETIQUETAS_TEMPERAMENTO: Record<Temperamento, string> = {
  DOCIL: 'Dócil',
  NERVIOSO: 'Nervioso',
  BRAVO: 'Bravo o agresivo',
};

export const TIPOS_ARCHIVO_CONSENTIMIENTO = { pdf: 'PDF', jpg: 'JPG', png: 'PNG' } as const;
