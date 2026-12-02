import { z } from 'zod';

export const idParamSchema = z.object({
  id: z
    .string({ error: 'El identificador es obligatorio' })
    .regex(/^\d+$/, { error: 'El identificador debe ser numérico' }),
});

export const cambiarEstadoSchema = z.object({
  activo: z.boolean({ error: 'El campo activo debe ser verdadero o falso' }),
});

export type CambiarEstadoInput = z.infer<typeof cambiarEstadoSchema>;
