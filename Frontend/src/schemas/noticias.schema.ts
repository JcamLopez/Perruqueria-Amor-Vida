import { z } from 'zod';
import { analizarEnlaceVideo } from '../utils/enlaces';
import type { NoticiaPayload } from '../types/noticias.types';

const texto = (minimo: number, maximo: number, vacio: string) =>
  z.string().trim().min(minimo, { error: vacio }).max(maximo, { error: `Máximo ${maximo} caracteres` });

// Mismas reglas que Backend/src/schemas/noticias.schema.ts.
export const noticiaSchema = z
  .object({
    titulo: texto(5, 120, 'Escribe el título (mínimo 5 caracteres)'),
    resumen: texto(10, 220, 'Escribe un resumen corto (mínimo 10 caracteres)'),
    contenido: texto(20, 10_000, 'Escribe el contenido (mínimo 20 caracteres)'),
    videoUrl: z
      .string()
      .trim()
      .max(500, { error: 'El enlace no puede superar 500 caracteres' })
      .refine((valor) => valor === '' || analizarEnlaceVideo(valor) !== null, {
        error: 'Pega un enlace https de YouTube, YouTube Shorts, Instagram Reels o TikTok',
      }),
    fechaPublicacion: z.string().min(1, { error: 'Elige la fecha de publicación' }),
    visiblePublico: z.boolean(),
    tipoRecomendacion: z.enum(['NINGUNO', 'SERVICIO', 'PAQUETE', 'PRODUCTO']),
    recomendacionId: z.number().nullable(),
  })
  .superRefine((datos, contexto) => {
    if (datos.tipoRecomendacion !== 'NINGUNO' && datos.recomendacionId === null) {
      contexto.addIssue({ code: 'custom', path: ['recomendacionId'], message: 'Elige el ítem a recomendar' });
    }
  })
  .transform(
    ({ tipoRecomendacion, recomendacionId, ...datos }): NoticiaPayload => ({
      ...datos,
      recomendacion:
        tipoRecomendacion === 'NINGUNO' || recomendacionId === null
          ? null
          : { tipo: tipoRecomendacion, id: recomendacionId },
    }),
  );

export type NoticiaFormularioEntrada = z.input<typeof noticiaSchema>;
export type NoticiaFormularioSalida = z.output<typeof noticiaSchema>;
