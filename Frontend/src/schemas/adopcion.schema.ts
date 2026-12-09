import { z } from 'zod';
import type { AnimalPayload } from '../types/adopcion.types';

const texto = (minimo: number, maximo: number, vacio: string) =>
  z.string().trim().min(minimo, { error: vacio }).max(maximo, { error: `Máximo ${maximo} caracteres` });

// Mismas reglas que Backend/src/schemas/adopcion.schema.ts.
export const animalSchema = z
  .object({
    nombre: texto(2, 60, 'Escribe el nombre'),
    especie: z.enum(['PERRO', 'GATO']),
    tamano: z.enum(['PEQUENO', 'MEDIANO', 'GRANDE']),
    sexo: z.enum(['MACHO', 'HEMBRA']),
    edadAproximada: texto(2, 40, 'Escribe la edad aproximada'),
    raza: z.string().trim().max(60, { error: 'Máximo 60 caracteres' }),
    vacunado: z.boolean(),
    esterilizado: z.boolean(),
    descripcion: texto(10, 1000, 'Cuenta algo de su carácter (mínimo 10 caracteres)'),
    visiblePublico: z.boolean(),
  })
  .transform((datos): AnimalPayload => ({ ...datos, raza: datos.raza || null }));

export type AnimalFormularioEntrada = z.input<typeof animalSchema>;
export type AnimalFormularioSalida = z.output<typeof animalSchema>;
