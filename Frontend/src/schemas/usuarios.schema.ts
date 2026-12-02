import { z } from 'zod';

// Mismas reglas que Backend/src/schemas/usuarios.schema.ts.
const nombreCompletoSchema = z
  .string({ error: 'El nombre completo es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(120, { error: 'El nombre no puede superar 120 caracteres' });

const correoSchema = z
  .string({ error: 'El correo es obligatorio' })
  .trim()
  .min(1, { error: 'Escribe el correo' })
  .max(120, { error: 'El correo no puede superar 120 caracteres' })
  .pipe(z.email({ error: 'El correo no es válido' }));

const passwordSchema = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(8, { error: 'La contraseña debe tener al menos 8 caracteres' })
  .max(72, { error: 'La contraseña no puede superar 72 caracteres' });

const rolIdSchema = z
  .number({ error: 'Selecciona un rol' })
  .int({ error: 'Selecciona un rol' })
  .positive({ error: 'Selecciona un rol' });

export const editarUsuarioSchema = z.object({
  nombreCompleto: nombreCompletoSchema,
  correo: correoSchema,
  rolId: rolIdSchema,
});

export const crearUsuarioSchema = editarUsuarioSchema
  .extend({
    password: passwordSchema,
    confirmarPassword: z.string(),
  })
  .refine((datos) => datos.password === datos.confirmarPassword, {
    error: 'Las contraseñas no coinciden',
    path: ['confirmarPassword'],
  });

export const restablecerPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmarPassword: z.string(),
  })
  .refine((datos) => datos.password === datos.confirmarPassword, {
    error: 'Las contraseñas no coinciden',
    path: ['confirmarPassword'],
  });

export type EditarUsuarioFormulario = z.infer<typeof editarUsuarioSchema>;
export type CrearUsuarioFormulario = z.infer<typeof crearUsuarioSchema>;
export type RestablecerPasswordFormulario = z.infer<typeof restablecerPasswordSchema>;
