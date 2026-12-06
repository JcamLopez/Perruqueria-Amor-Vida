import { z } from 'zod';
import { descripcionCatalogoSchema, precioCatalogoSchema } from './catalogo.schema';

// Mismas reglas que los schemas de categorías y productos del Backend.

const STOCK_MAXIMO = 1_000_000;

export const categoriaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el nombre de la categoría' })
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(80, { error: 'El nombre no puede superar 80 caracteres' }),
  descripcion: z
    .string()
    .trim()
    .max(255, { error: 'La descripción no puede superar 255 caracteres' })
    .transform((valor) => (valor === '' ? null : valor)),
});

const stockSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, { error: 'Escribe un número entero, sin signos ni puntos' })
  .transform(Number)
  .pipe(z.number().max(STOCK_MAXIMO, { error: 'La cantidad supera el máximo permitido' }));

export const productoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el nombre del producto' })
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(120, { error: 'El nombre no puede superar 120 caracteres' }),
  categoriaId: z.string().min(1, { error: 'Selecciona la categoría' }).transform(Number),
  descripcion: descripcionCatalogoSchema,
  precioVenta: precioCatalogoSchema,
  stockActual: stockSchema,
  stockMinimo: stockSchema,
  // Un input de fecha vacío entrega ''.
  fechaVencimiento: z.string().transform((valor) => valor || null),
  activo: z.boolean(),
  visiblePublico: z.boolean(),
});

export type CategoriaFormularioEntrada = z.input<typeof categoriaSchema>;
export type CategoriaFormularioSalida = z.output<typeof categoriaSchema>;
export type ProductoFormularioEntrada = z.input<typeof productoSchema>;
export type ProductoFormularioSalida = z.output<typeof productoSchema>;
