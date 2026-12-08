import { z } from 'zod';
import type { CrearGanadorPayload } from '../types/ganadores.types';
import { hoyCalendario } from '../utils/fechas';

const opcional = (maximo: number) => z.string().trim().max(maximo, { error: `Máximo ${maximo} caracteres` });

// Mismas reglas que Backend/src/schemas/ganadores.schema.ts. La autorización solo se exige al crear.
export const crearEsquemaGanador = (exigirAutorizacion: boolean) =>
  z
    .object({
      nombreGanador: z
        .string()
        .trim()
        .min(2, { error: 'Escribe el nombre del ganador' })
        .max(80, { error: 'Máximo 80 caracteres' }),
      nombreMascota: opcional(60),
      premio: z.string().trim().min(3, { error: 'Escribe el premio' }).max(255, { error: 'Máximo 255 caracteres' }),
      categoriaPeriodo: z.enum(['SEMANAL', 'MENSUAL', 'ANUAL', 'RETO']),
      etiquetaPeriodo: opcional(60),
      // Valor del selector; vacío = sin campaña.
      campanaId: z.string(),
      mensaje: opcional(500),
      fechaEntrega: z
        .string()
        .min(1, { error: 'Elige la fecha de entrega' })
        .refine((dia) => dia <= hoyCalendario(), { error: 'La fecha de entrega no puede ser futura' }),
      visiblePublico: z.boolean(),
      // Vacío = sin límite.
      visibleHasta: z.string(),
      autorizacionCliente: z.boolean(),
    })
    .superRefine((datos, contexto) => {
      if (datos.visibleHasta && datos.visibleHasta < datos.fechaEntrega) {
        contexto.addIssue({
          code: 'custom',
          path: ['visibleHasta'],
          message: 'La fecha límite no puede ser anterior a la fecha de entrega',
        });
      }
      if (exigirAutorizacion && !datos.autorizacionCliente) {
        contexto.addIssue({
          code: 'custom',
          path: ['autorizacionCliente'],
          message: 'Confirma que el cliente autorizó publicar su nombre y foto',
        });
      }
    })
    .transform(
      (datos): CrearGanadorPayload => ({
        ...datos,
        nombreMascota: datos.nombreMascota || null,
        etiquetaPeriodo: datos.etiquetaPeriodo || null,
        mensaje: datos.mensaje || null,
        visibleHasta: datos.visibleHasta || null,
        campanaId: datos.campanaId ? Number(datos.campanaId) : null,
      }),
    );

export type GanadorFormularioEntrada = z.input<ReturnType<typeof crearEsquemaGanador>>;
export type GanadorFormularioSalida = z.output<ReturnType<typeof crearEsquemaGanador>>;
