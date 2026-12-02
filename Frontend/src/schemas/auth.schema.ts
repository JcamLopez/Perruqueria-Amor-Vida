import { z } from 'zod';

// Mismas reglas y mensajes que Backend/src/schemas/auth.schema.ts.
export const loginSchema = z.object({
  correo: z
    .string({ error: 'El correo es obligatorio' })
    .trim()
    .min(1, { error: 'Escribe tu correo' })
    .pipe(z.email({ error: 'El correo no es válido' })),
  password: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(1, { error: 'Escribe tu contraseña' }),
});

export type LoginFormulario = z.infer<typeof loginSchema>;
