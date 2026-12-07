import { z } from 'zod';
import { activoSchema } from './catalogo.schema.js';
import { booleanoQuerySchema, busquedaQuerySchema, errorObjetoEstricto, paginacionQuerySchema } from './comunes.schema.js';

const camposCategoria = {
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(80, { error: 'El nombre no puede superar 80 caracteres' }),
  // Texto vacío se guarda como null para poder limpiar la descripción.
  descripcion: z
    .string({ error: 'La descripción debe ser texto' })
    .trim()
    .max(255, { error: 'La descripción no puede superar 255 caracteres' })
    .transform((valor) => (valor === '' ? null : valor))
    .nullable()
    .optional(),
};

export const crearCategoriaSchema = z.strictObject(
  { ...camposCategoria, activo: activoSchema.default(true) },
  { error: errorObjetoEstricto },
);

// PUT: el estado se cambia por su propio endpoint.
export const actualizarCategoriaSchema = z.strictObject(camposCategoria, { error: errorObjetoEstricto });

export const listarCategoriasQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  activo: booleanoQuerySchema('El filtro activo').optional(),
  conConteo: booleanoQuerySchema('El parámetro conConteo').optional(),
});

export type CrearCategoriaInput = z.infer<typeof crearCategoriaSchema>;
export type ActualizarCategoriaInput = z.infer<typeof actualizarCategoriaSchema>;
export type ListarCategoriasQuery = z.infer<typeof listarCategoriasQuerySchema>;
