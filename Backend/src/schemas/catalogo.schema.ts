import { z } from 'zod';
import { booleanoQuerySchema, busquedaQuerySchema, paginacionQuerySchema } from './comunes.schema.js';

// Reglas comunes de los elementos del catálogo (servicios y paquetes).

// Límite de Decimal(12, 2): 10 dígitos enteros.
export const PRECIO_MAXIMO = 9_999_999_999.99;

export const nombreCatalogoSchema = z
  .string({ error: 'El nombre es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(100, { error: 'El nombre no puede superar 100 caracteres' });

// Texto vacío se guarda como null para poder limpiar la descripción.
export const descripcionCatalogoSchema = z
  .string({ error: 'La descripción debe ser texto' })
  .trim()
  .max(1000, { error: 'La descripción no puede superar 1000 caracteres' })
  .transform((valor) => (valor === '' ? null : valor))
  .nullable()
  .optional();

// Decimal(12, 2): número positivo con máximo 2 decimales (el COP normalmente no usa centavos).
export function tieneMaximoDosDecimales(valor: number): boolean {
  return Math.abs(Math.round(valor * 100) - valor * 100) < 1e-6;
}

export const precioCatalogoSchema = z
  .number({ error: 'El precio es obligatorio y debe ser un número' })
  .positive({ error: 'El precio debe ser mayor que cero' })
  .max(PRECIO_MAXIMO, { error: 'El precio supera el máximo permitido' })
  .refine(tieneMaximoDosDecimales, { error: 'El precio admite máximo 2 decimales' });

// Tiempo que ocupa en la agenda: de 15 minutos a 8 horas, en pasos de 5.
export const duracionMinutosSchema = z
  .number({ error: 'La duración debe ser un número de minutos' })
  .int({ error: 'La duración debe ser un número entero de minutos' })
  .min(15, { error: 'La duración mínima es de 15 minutos' })
  .max(480, { error: 'La duración máxima es de 8 horas' })
  .multipleOf(5, { error: 'La duración debe ir en pasos de 5 minutos' });

export const activoSchema = z.boolean({ error: 'El campo activo debe ser verdadero o falso' });
export const visiblePublicoSchema = z.boolean({ error: 'El campo visiblePublico debe ser verdadero o falso' });

export const listarCatalogoQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  activo: booleanoQuerySchema('El filtro activo').optional(),
  visiblePublico: booleanoQuerySchema('El filtro visiblePublico').optional(),
  orden: z
    .enum(['nombre', 'precio'], { error: 'El orden debe ser nombre o precio' })
    .default('nombre'),
  direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('asc'),
});
