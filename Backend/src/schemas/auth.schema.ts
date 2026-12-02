import { z } from 'zod';

export const loginSchema = z.object({
  correo: z
    .string({ error: 'El correo es obligatorio' })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'El correo no es válido' })),
  password: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(1, { error: 'La contraseña es obligatoria' }),
});

export type LoginInput = z.infer<typeof loginSchema>;
