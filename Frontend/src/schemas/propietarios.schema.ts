import { z } from 'zod';
import { normalizarDocumento, normalizarTelefono } from '../utils/documento';

// Mismas reglas que Backend/src/schemas/propietarios.schema.ts.
const documentoSchema = z
  .string({ error: 'El documento es obligatorio' })
  .transform(normalizarDocumento)
  .pipe(
    z
      .string()
      .min(1, { error: 'Escribe el documento' })
      .regex(/^\d{6,10}$/, { error: 'El documento debe tener entre 6 y 10 dígitos, solo números' }),
  );

const telefonoSchema = z
  .string({ error: 'El teléfono es obligatorio' })
  .transform(normalizarTelefono)
  .pipe(
    z
      .string()
      .min(1, { error: 'Escribe el teléfono' })
      .regex(/^\d{10}$/, { error: 'El teléfono debe tener exactamente 10 dígitos' }),
  );

export const propietarioSchema = z.object({
  documento: documentoSchema,
  nombreCompleto: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el nombre completo' })
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(120, { error: 'El nombre no puede superar 120 caracteres' }),
  telefono: telefonoSchema,
  correo: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, { error: 'El correo no puede superar 120 caracteres' })
    .refine((valor) => valor === '' || z.email().safeParse(valor).success, { error: 'El correo no es válido' })
    .transform((valor) => (valor === '' ? null : valor)),
  direccion: z
    .string()
    .trim()
    .min(1, { error: 'Escribe la dirección' })
    .min(5, { error: 'La dirección debe tener al menos 5 caracteres' })
    .max(200, { error: 'La dirección no puede superar 200 caracteres' }),
});

export type PropietarioFormularioEntrada = z.input<typeof propietarioSchema>;
export type PropietarioFormularioSalida = z.output<typeof propietarioSchema>;
