import { z } from 'zod';
import { CANTIDAD_MAXIMA } from '../config/ordenes';
import { deEntradaFechaHora } from '../utils/fechas';

// Mismas reglas que Backend/src/schemas/ordenes.schema.ts. `itemId` evita chocar con la clave de useFieldArray.
const lineaSchema = z.object({
  tipo: z.enum(['SERVICIO', 'PAQUETE']),
  itemId: z.number().int().positive(),
  cantidad: z
    .number()
    .int()
    .min(1, { error: 'La cantidad mínima es 1' })
    .max(CANTIDAD_MAXIMA, { error: `La cantidad máxima es ${CANTIDAD_MAXIMA}` }),
  promocionId: z.number().int().positive().nullable(),
});

export const ordenSchema = z.object({
  mascotaId: z
    .number()
    .int()
    .positive()
    .nullable()
    .refine((valor): boolean => valor !== null, { error: 'Selecciona la mascota' }),
  fechaAtencion: z.string().refine((valor) => deEntradaFechaHora(valor) !== undefined, {
    error: 'Indica la fecha y la hora de la atención',
  }),
  observaciones: z.string().trim().max(2000, { error: 'Las observaciones no pueden superar 2000 caracteres' }),
  items: z
    .array(lineaSchema)
    .min(1, { error: 'Agrega al menos un servicio o paquete' })
    .max(30, { error: 'Una orden admite máximo 30 ítems' }),
});

export type OrdenFormulario = z.infer<typeof ordenSchema>;
