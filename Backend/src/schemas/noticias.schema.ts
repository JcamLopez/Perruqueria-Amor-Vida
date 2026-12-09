import { z } from 'zod';
import { errorObjetoEstricto } from './comunes.schema.js';
import { videoUrlSchema } from './galeria.schema.js';

const texto = (nombre: string, minimo: number, maximo: number) =>
  z
    .string({ error: `${nombre} es obligatorio` })
    .trim()
    .min(minimo, { error: `${nombre} debe tener al menos ${minimo} caracteres` })
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` });

const booleano = (campo: string) => z.boolean({ error: `El campo ${campo} debe ser verdadero o falso` });

export const TIPOS_RECOMENDACION = ['SERVICIO', 'PAQUETE', 'PRODUCTO'] as const;

export const noticiaSchema = z.strictObject(
  {
    titulo: texto('El título', 5, 120),
    resumen: texto('El resumen', 10, 220),
    contenido: texto('El contenido', 20, 10_000),
    // Vacío, null o ausente = sin video. Mismos enlaces que la galería.
    videoUrl: z.preprocess((valor) => (valor === '' || valor === undefined ? null : valor), videoUrlSchema.nullable()),
    // Un solo ítem recomendado, o ninguno.
    recomendacion: z
      .strictObject(
        {
          tipo: z.enum(TIPOS_RECOMENDACION, { error: 'El tipo debe ser SERVICIO, PAQUETE o PRODUCTO' }),
          id: z.number({ error: 'Elige el ítem a recomendar' }).int().positive(),
        },
        { error: errorObjetoEstricto },
      )
      .nullable()
      .optional()
      .transform((valor) => valor ?? null),
    // Sin valor: hoy al crear y sin cambios al editar. Puede ser futura (programada).
    fechaPublicacion: z.iso.date({ error: 'La fecha de publicación no es válida' }).optional(),
    visiblePublico: booleano('visiblePublico').optional(),
  },
  { error: errorObjetoEstricto },
);

export const estadoNoticiaSchema = z
  .strictObject(
    { visiblePublico: booleano('visiblePublico').optional(), activo: booleano('activo').optional() },
    { error: errorObjetoEstricto },
  )
  .refine((datos) => datos.visiblePublico !== undefined || datos.activo !== undefined, {
    error: 'Indica visiblePublico o activo',
  });

export const listarNoticiasPublicasSchema = z.object({
  pagina: z.coerce.number({ error: 'La página debe ser un número' }).int().min(1).max(10_000).default(1),
  porPagina: z.coerce.number({ error: 'El tamaño de página debe ser un número' }).int().min(1).max(12).default(9),
});

export const slugParamSchema = z.object({
  slug: z.string().max(160).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: 'El enlace de la noticia no es válido' }),
});

export type NoticiaInput = z.infer<typeof noticiaSchema>;
export type EstadoNoticiaInput = z.infer<typeof estadoNoticiaSchema>;
export type ListarNoticiasPublicasQuery = z.infer<typeof listarNoticiasPublicasSchema>;
export type TipoRecomendacion = (typeof TIPOS_RECOMENDACION)[number];
