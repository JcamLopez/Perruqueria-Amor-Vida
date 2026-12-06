import { z } from 'zod';
import {
  activoSchema,
  descripcionCatalogoSchema,
  precioCatalogoSchema,
  visiblePublicoSchema,
} from './catalogo.schema.js';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  idQuerySchema,
  paginacionQuerySchema,
} from './comunes.schema.js';

export const STOCK_MAXIMO = 1_000_000;

function stockSchema(etiqueta: string) {
  return z
    .number({ error: `${etiqueta} es obligatorio y debe ser un número` })
    .int({ error: `${etiqueta} debe ser un número entero` })
    .min(0, { error: `${etiqueta} no puede ser negativo` })
    .max(STOCK_MAXIMO, { error: `${etiqueta} supera el máximo permitido` });
}

const camposProducto = {
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(120, { error: 'El nombre no puede superar 120 caracteres' }),
  categoriaId: z
    .number({ error: 'Selecciona la categoría' })
    .int({ error: 'La categoría no es válida' })
    .positive({ error: 'La categoría no es válida' }),
  descripcion: descripcionCatalogoSchema,
  precioVenta: precioCatalogoSchema,
  stockMinimo: stockSchema('El stock mínimo'),
  fechaVencimiento: z.iso
    .date({ error: 'La fecha de vencimiento debe tener formato AAAA-MM-DD' })
    .nullable()
    .optional(),
  activo: activoSchema,
  visiblePublico: visiblePublicoSchema,
};

export const crearProductoSchema = z.strictObject(
  {
    ...camposProducto,
    stockActual: stockSchema('El stock actual'),
    activo: activoSchema.default(true),
    visiblePublico: visiblePublicoSchema.default(true),
  },
  { error: errorObjetoEstricto },
);

// PUT: reemplaza los datos editables. El stock omitido se conserva, para no pisar movimientos recientes.
export const actualizarProductoSchema = z.strictObject(
  { ...camposProducto, stockActual: stockSchema('El stock actual').optional() },
  { error: errorObjetoEstricto },
);

export const listarProductosQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  categoriaId: idQuerySchema('La categoría').optional(),
  activo: booleanoQuerySchema('El filtro activo').optional(),
  visiblePublico: booleanoQuerySchema('El filtro visiblePublico').optional(),
  stockBajo: booleanoQuerySchema('El filtro stockBajo').optional(),
  sinStock: booleanoQuerySchema('El filtro sinStock').optional(),
  proximosAVencer: booleanoQuerySchema('El filtro proximosAVencer').optional(),
  vencidos: booleanoQuerySchema('El filtro vencidos').optional(),
  orden: z
    .enum(['nombre', 'precio', 'stock', 'vencimiento'], { error: 'El orden no es válido' })
    .default('nombre'),
  direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('asc'),
});

export type CrearProductoInput = z.infer<typeof crearProductoSchema>;
export type ActualizarProductoInput = z.infer<typeof actualizarProductoSchema>;
export type ListarProductosQuery = z.infer<typeof listarProductosQuerySchema>;
