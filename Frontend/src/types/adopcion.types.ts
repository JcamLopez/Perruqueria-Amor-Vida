import type { TamanoMascota } from './citas.types';

export type EspecieAnimal = 'PERRO' | 'GATO';
export type SexoAnimal = 'MACHO' | 'HEMBRA';
export type EstadoAdopcion = 'DISPONIBLE' | 'ADOPTADO';

interface DatosAnimal {
  nombre: string;
  especie: EspecieAnimal;
  tamano: TamanoMascota;
  sexo: SexoAnimal;
  edadAproximada: string;
  raza: string | null;
  vacunado: boolean;
  esterilizado: boolean;
  descripcion: string;
}

export interface AnimalPublico extends DatosAnimal {
  id: number;
  // La primera es la portada.
  imagenes: string[];
}

export interface FotoAdopcion {
  id: number;
  url: string;
}

export interface AnimalAdopcion extends DatosAnimal {
  id: number;
  fotos: FotoAdopcion[];
  estado: EstadoAdopcion;
  orden: number;
  visiblePublico: boolean;
  activo: boolean;
}

export interface AnimalPayload extends DatosAnimal {
  visiblePublico: boolean;
}

export interface CambioEstadoAnimal {
  estado?: EstadoAdopcion;
  visiblePublico?: boolean;
}
