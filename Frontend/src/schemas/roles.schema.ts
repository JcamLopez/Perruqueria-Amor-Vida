import { z } from 'zod';

// Mismas reglas que Backend/src/schemas/roles.schema.ts.
export const rolSchema = z.object({
  nombre: z
    .string({ error: 'El nombre del rol es obligatorio' })
    .trim()
    .min(3, { error: 'El nombre del rol debe tener al menos 3 caracteres' })
    .max(80, { error: 'El nombre del rol no puede superar 80 caracteres' }),
  descripcion: z
    .string({ error: 'La descripción debe ser texto' })
    .trim()
    .max(255, { error: 'La descripción no puede superar 255 caracteres' }),
  permisoIds: z
    .array(z.number().int().positive())
    .min(1, { error: 'Selecciona al menos un permiso para el rol' }),
});

export type RolFormulario = z.infer<typeof rolSchema>;
