import { z } from 'zod';
import { errorObjetoEstricto } from './comunes.schema.js';

const texto = (nombre: string, minimo: number, maximo: number) =>
  z
    .string({ error: `${nombre} es obligatorio` })
    .trim()
    .min(minimo, { error: `${nombre} debe tener al menos ${minimo} caracteres` })
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` });

const booleano = (campo: string) => z.boolean({ error: `El campo ${campo} debe ser verdadero o falso` });

export const animalAdopcionSchema = z.strictObject(
  {
    nombre: texto('El nombre', 2, 60),
    especie: z.enum(['PERRO', 'GATO'], { error: 'La especie debe ser PERRO o GATO' }),
    tamano: z.enum(['PEQUENO', 'MEDIANO', 'GRANDE'], { error: 'El tamaño debe ser PEQUENO, MEDIANO o GRANDE' }),
    sexo: z.enum(['MACHO', 'HEMBRA'], { error: 'El sexo debe ser MACHO o HEMBRA' }),
    edadAproximada: texto('La edad aproximada', 2, 40),
    raza: z
      .string({ error: 'La raza debe ser un texto' })
      .trim()
      .max(60, { error: 'La raza no puede superar 60 caracteres' })
      .nullish()
      .transform((valor) => valor || null),
    vacunado: booleano('vacunado'),
    esterilizado: booleano('esterilizado'),
    descripcion: texto('La descripción', 10, 1000),
    visiblePublico: booleano('visiblePublico').optional(),
  },
  { error: errorObjetoEstricto },
);

export const estadoAdopcionSchema = z
  .strictObject(
    {
      estado: z.enum(['DISPONIBLE', 'ADOPTADO'], { error: 'El estado debe ser DISPONIBLE o ADOPTADO' }).optional(),
      visiblePublico: booleano('visiblePublico').optional(),
      activo: booleano('activo').optional(),
    },
    { error: errorObjetoEstricto },
  )
  .refine((datos) => Object.values(datos).some((valor) => valor !== undefined), {
    error: 'Indica estado, visiblePublico o activo',
  });

export const fotoAdopcionParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, { error: 'El identificador debe ser numérico' }),
  fotoId: z.string().regex(/^\d+$/, { error: 'El identificador de la foto debe ser numérico' }),
});

export type AnimalAdopcionInput = z.infer<typeof animalAdopcionSchema>;
export type EstadoAdopcionInput = z.infer<typeof estadoAdopcionSchema>;
