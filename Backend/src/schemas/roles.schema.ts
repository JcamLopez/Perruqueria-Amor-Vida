import { z } from 'zod';

const nombreRolSchema = z
  .string({ error: 'El nombre del rol es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre del rol debe tener al menos 3 caracteres' })
  .max(80, { error: 'El nombre del rol no puede superar 80 caracteres' });

const descripcionRolSchema = z
  .string({ error: 'La descripción debe ser texto' })
  .trim()
  .max(255, { error: 'La descripción no puede superar 255 caracteres' })
  .nullable()
  .optional();

const permisoIdsSchema = z
  .array(
    z
      .number({ error: 'Identificador de permiso inválido' })
      .int({ error: 'Identificador de permiso inválido' })
      .positive({ error: 'Identificador de permiso inválido' }),
    { error: 'Debes enviar la lista de permisos' },
  )
  .transform((ids) => [...new Set(ids)]);

export const crearRolSchema = z.object({
  nombre: nombreRolSchema,
  descripcion: descripcionRolSchema,
  permisoIds: permisoIdsSchema,
});

export const actualizarRolSchema = crearRolSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar',
  });

export type CrearRolInput = z.infer<typeof crearRolSchema>;
export type ActualizarRolInput = z.infer<typeof actualizarRolSchema>;
