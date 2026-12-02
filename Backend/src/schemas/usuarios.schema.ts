import { z } from 'zod';

const nombreCompletoSchema = z
  .string({ error: 'El nombre completo es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(120, { error: 'El nombre no puede superar 120 caracteres' });

const correoSchema = z
  .string({ error: 'El correo es obligatorio' })
  .trim()
  .toLowerCase()
  .max(120, { error: 'El correo no puede superar 120 caracteres' })
  .pipe(z.email({ error: 'El correo no es válido' }));

const passwordSchema = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(8, { error: 'La contraseña debe tener al menos 8 caracteres' })
  .max(72, { error: 'La contraseña no puede superar 72 caracteres' });

const rolIdSchema = z
  .number({ error: 'Debes seleccionar un rol' })
  .int({ error: 'Rol inválido' })
  .positive({ error: 'Rol inválido' });

const camposUsuarioSchema = z.object({
  nombreCompleto: nombreCompletoSchema,
  correo: correoSchema,
  rolId: rolIdSchema,
});

export const crearUsuarioSchema = camposUsuarioSchema.extend({
  password: passwordSchema,
});

export const actualizarUsuarioSchema = camposUsuarioSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar',
  });

export const restablecerPasswordSchema = z.object({
  password: passwordSchema,
});

export type CrearUsuarioInput = z.infer<typeof crearUsuarioSchema>;
export type ActualizarUsuarioInput = z.infer<typeof actualizarUsuarioSchema>;
export type RestablecerPasswordInput = z.infer<typeof restablecerPasswordSchema>;
