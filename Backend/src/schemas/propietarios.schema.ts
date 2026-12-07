import { z } from 'zod';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  paginacionQuerySchema,
} from './comunes.schema.js';

// Normaliza el documento quitando espacios y puntos ("1.234 567" → "1234567").
export function normalizarDocumento(valor: string): string {
  return valor.replace(/[\s.]+/g, '');
}

// Normaliza el teléfono quitando espacios y guiones ("300-123 4567" → "3001234567").
export function normalizarTelefono(valor: string): string {
  return valor.replace(/[\s-]+/g, '');
}

export const documentoSchema = z
  .string({ error: 'El documento es obligatorio' })
  .transform(normalizarDocumento)
  .pipe(
    z.string().regex(/^\d{6,10}$/, { error: 'El documento debe tener entre 6 y 10 dígitos, solo números' }),
  );

const nombreCompletoSchema = z
  .string({ error: 'El nombre completo es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(120, { error: 'El nombre no puede superar 120 caracteres' });

const telefonoSchema = z
  .string({ error: 'El teléfono es obligatorio' })
  .transform(normalizarTelefono)
  .pipe(z.string().regex(/^\d{10}$/, { error: 'El teléfono debe tener exactamente 10 dígitos' }));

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

// Obligatoria al crear; al editar puede omitirse, pero si se envía debe ser válida.
const direccionSchema = z
  .string({ error: 'La dirección es obligatoria' })
  .trim()
  .min(5, { error: 'La dirección debe tener al menos 5 caracteres' })
  .max(200, { error: 'La dirección no puede superar 200 caracteres' });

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
