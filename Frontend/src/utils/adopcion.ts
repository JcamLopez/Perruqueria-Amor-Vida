import type { AnimalPublico, EspecieAnimal, SexoAnimal } from '../types/adopcion.types';
import { ETIQUETA_TAMANO } from './citas';

export const MAXIMO_FOTOS_ADOPCION = 5;

export const ETIQUETA_ESPECIE: Readonly<Record<EspecieAnimal, string>> = { PERRO: 'Perro', GATO: 'Gato' };
export const ETIQUETA_SEXO: Readonly<Record<SexoAnimal, string>> = { MACHO: 'Macho', HEMBRA: 'Hembra' };

// "Perro · Hembra · Mediano".
export const resumenAnimal = (animal: Pick<AnimalPublico, 'especie' | 'sexo' | 'tamano'>) =>
  [ETIQUETA_ESPECIE[animal.especie], ETIQUETA_SEXO[animal.sexo], ETIQUETA_TAMANO[animal.tamano]].join(' · ');

export const mensajeAdopcion = (nombre: string) => `Hola, vi a ${nombre} en la sección de adopción y quiero saber más.`;
