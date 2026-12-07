import { z } from 'zod';
import type { CrearPublicacionPayload } from '../types/galeria.types';
import { analizarEnlaceVideo } from '../utils/enlaces';

// Mismas reglas que Backend/src/schemas/galeria.schema.ts.
export const publicacionSchema = z
  .object({
    tipo: z.enum(['ANTES_DESPUES', 'VIDEO']),
    titulo: z
      .string()
      .trim()
      .min(1, { error: 'Escribe un título' })
      .min(3, { error: 'El título debe tener al menos 3 caracteres' })
      .max(120, { error: 'El título no puede superar 120 caracteres' }),
    descripcion: z.string().trim().max(500, { error: 'La descripción no puede superar 500 caracteres' }),
    videoUrl: z.string().trim().max(500, { error: 'El enlace no puede superar 500 caracteres' }),
    visiblePublico: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    if (datos.tipo !== 'VIDEO') return;
    if (datos.videoUrl === '') {
      contexto.addIssue({ code: 'custom', path: ['videoUrl'], message: 'Pega el enlace del video' });
    } else if (!analizarEnlaceVideo(datos.videoUrl)) {
      contexto.addIssue({
        code: 'custom',
        path: ['videoUrl'],
        message: 'Pega un enlace https de YouTube, YouTube Shorts, Instagram Reels o TikTok',
      });
    }
  })
  .transform(
    (datos): CrearPublicacionPayload => ({
      tipo: datos.tipo,
      titulo: datos.titulo,
      descripcion: datos.descripcion || null,
      visiblePublico: datos.visiblePublico,
      ...(datos.tipo === 'VIDEO' ? { videoUrl: datos.videoUrl } : {}),
    }),
  );

export type PublicacionFormularioEntrada = z.input<typeof publicacionSchema>;
export type PublicacionFormularioSalida = z.output<typeof publicacionSchema>;
