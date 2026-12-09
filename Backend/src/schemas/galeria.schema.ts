import { z } from 'zod';
import { analizarEnlaceVideo } from '../utils/enlaces.js';
import { errorObjetoEstricto } from './comunes.schema.js';

export const CAMPOS_IMAGEN_GALERIA = ['antes', 'despues', 'miniatura'] as const;
export type CampoImagenGaleria = (typeof CAMPOS_IMAGEN_GALERIA)[number];

const tituloSchema = z
  .string({ error: 'El título es obligatorio' })
  .trim()
  .min(3, { error: 'El título debe tener al menos 3 caracteres' })
  .max(120, { error: 'El título no puede superar 120 caracteres' });

const descripcionSchema = z
  .string({ error: 'La descripción debe ser un texto' })
  .trim()
  .max(500, { error: 'La descripción no puede superar 500 caracteres' })
  .nullish()
  .transform((valor) => valor || null);

export const videoUrlSchema = z
  .string({ error: 'El enlace del video es obligatorio' })
  .trim()
  .max(500, { error: 'El enlace no puede superar 500 caracteres' })
  .refine((valor) => analizarEnlaceVideo(valor) !== null, {
    error: 'Pega un enlace https de YouTube, YouTube Shorts, Instagram Reels o TikTok',
  });

const visibleSchema = z.boolean({ error: 'El campo visiblePublico debe ser verdadero o falso' });

const camposComunes = {
  titulo: tituloSchema,
  descripcion: descripcionSchema,
  visiblePublico: visibleSchema.optional(),
};

// Al crear se elige el tipo; los videos exigen su enlace y las transformaciones no lo admiten.
export const crearPublicacionSchema = z.discriminatedUnion(
  'tipo',
  [
    z.strictObject({ tipo: z.literal('ANTES_DESPUES'), ...camposComunes }, { error: errorObjetoEstricto }),
    z.strictObject({ tipo: z.literal('VIDEO'), ...camposComunes, videoUrl: videoUrlSchema }, { error: errorObjetoEstricto }),
  ],
  { error: 'El tipo debe ser ANTES_DESPUES o VIDEO' },
);

// El tipo es inmutable: no se acepta en la edición.
export const actualizarPublicacionSchema = z.strictObject(
  { ...camposComunes, videoUrl: videoUrlSchema.optional() },
  { error: errorObjetoEstricto },
);

export const cambiarEstadoPublicacionSchema = z
  .strictObject(
    {
      activo: z.boolean({ error: 'El campo activo debe ser verdadero o falso' }).optional(),
      visiblePublico: visibleSchema.optional(),
    },
    { error: errorObjetoEstricto },
  )
  .refine((datos) => datos.activo !== undefined || datos.visiblePublico !== undefined, {
    error: 'Indica activo o visiblePublico',
  });

export const reordenarGaleriaSchema = z.strictObject(
  {
    ids: z
      .array(z.number({ error: 'Cada id debe ser numérico' }).int().positive(), { error: 'Envía la lista de ids' })
      .min(1, { error: 'La lista de ids no puede estar vacía' })
      .max(500, { error: 'Demasiadas publicaciones' })
      .refine((ids) => new Set(ids).size === ids.length, { error: 'La lista tiene ids repetidos' }),
  },
  { error: errorObjetoEstricto },
);

export const imagenGaleriaParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, { error: 'El identificador debe ser numérico' }),
  campo: z.enum(CAMPOS_IMAGEN_GALERIA, { error: 'La imagen debe ser antes, despues o miniatura' }),
});

export type CrearPublicacionInput = z.infer<typeof crearPublicacionSchema>;
export type ActualizarPublicacionInput = z.infer<typeof actualizarPublicacionSchema>;
export type CambiarEstadoPublicacionInput = z.infer<typeof cambiarEstadoPublicacionSchema>;
export type ReordenarGaleriaInput = z.infer<typeof reordenarGaleriaSchema>;
