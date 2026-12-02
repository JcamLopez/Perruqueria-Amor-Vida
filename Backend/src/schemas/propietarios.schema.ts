import { z } from 'zod';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  paginacionQuerySchema,
} from './comunes.schema.js';

// Normaliza el documento: sin espacios ni puntos y en mayúsculas ("1.234 567" → "1234567").
export function normalizarDocumento(valor: string): string {
  return valor.replace(/[\s.]+/g, '').toUpperCase();
}

const documentoSchema = z
  .string({ error: 'El documento es obligatorio' })
  .transform(normalizarDocumento)
  .pipe(
    z
      .string()
      .min(4, { error: 'El documento debe tener al menos 4 caracteres' })
      .max(40, { error: 'El documento no puede superar 40 caracteres' })
      .regex(/^[A-Z0-9-]+$/, { error: 'El documento solo puede contener letras, números y guiones' }),
  );

const nombreCompletoSchema = z
  .string({ error: 'El nombre completo es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(120, { error: 'El nombre no puede superar 120 caracteres' });

const telefonoSchema = z
  .string({ error: 'El teléfono es obligatorio' })
  .trim()
  .min(7, { error: 'El teléfono debe tener al menos 7 caracteres' })
  .max(30, { error: 'El teléfono no puede superar 30 caracteres' })
  .regex(/^[0-9+()\s-]+$/, { error: 'El teléfono solo puede contener números, espacios y los símbolos + ( ) -' });

// Texto vacío se guarda como null para poder limpiar campos opcionales.
const correoSchema = z
  .string({ error: 'El correo debe ser texto' })
  .trim()
  .toLowerCase()
  .max(120, { error: 'El correo no puede superar 120 caracteres' })
  .transform((valor) => (valor === '' ? null : valor))
  .pipe(z.email({ error: 'El correo no es válido' }).nullable())
  .nullable()
  .optional();

const direccionSchema = z
  .string({ error: 'La dirección debe ser texto' })
  .trim()
  .max(200, { error: 'La dirección no puede superar 200 caracteres' })
  .transform((valor) => (valor === '' ? null : valor))
  .nullable()
  .optional();

const camposPropietario = {
  documento: documentoSchema,
  nombreCompleto: nombreCompletoSchema,
  telefono: telefonoSchema,
  correo: correoSchema,
  direccion: direccionSchema,
};

export const crearPropietarioSchema = z.strictObject(camposPropietario, { error: errorObjetoEstricto });

export const actualizarPropietarioSchema = z
  .strictObject(camposPropietario, { error: errorObjetoEstricto })
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar',
  });

export const listarPropietariosQuerySchema = paginacionQuerySchema.extend({
  q: busquedaQuerySchema,
  activo: booleanoQuerySchema('El filtro activo').optional(),
});

export type CrearPropietarioInput = z.infer<typeof crearPropietarioSchema>;
export type ActualizarPropietarioInput = z.infer<typeof actualizarPropietarioSchema>;
export type ListarPropietariosQuery = z.infer<typeof listarPropietariosQuerySchema>;
