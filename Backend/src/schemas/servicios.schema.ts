import { z } from 'zod';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  paginacionQuerySchema,
} from './comunes.schema.js';

// Límite de Decimal(12, 2): 10 dígitos enteros.
export const PRECIO_MAXIMO = 9_999_999_999.99;

const nombreSchema = z
  .string({ error: 'El nombre es obligatorio' })
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(100, { error: 'El nombre no puede superar 100 caracteres' });

// Texto vacío se guarda como null para poder limpiar la descripción.
const descripcionSchema = z
  .string({ error: 'La descripción debe ser texto' })
  .trim()
  .max(1000, { error: 'La descripción no puede superar 1000 caracteres' })
  .transform((valor) => (valor === '' ? null : valor))
  .nullable()
  .optional();

// Decimal(12, 2): número positivo con máximo 2 decimales (el COP normalmente no usa centavos).
function tieneMaximoDosDecimales(valor: number): boolean {
  return Math.abs(Math.round(valor * 100) - valor * 100) < 1e-6;
}

const precioSchema = z
  .number({ error: 'El precio es obligatorio y debe ser un número' })
  .positive({ error: 'El precio debe ser mayor que cero' })
  .max(PRECIO_MAXIMO, { error: 'El precio supera el máximo permitido' })
  .refine(tieneMaximoDosDecimales, { error: 'El precio admite máximo 2 decimales' });

const camposServicio = {
  nombre: nombreSchema,
  descripcion: descripcionSchema,
  precio: precioSchema,
  activo: z.boolean({ error: 'El campo activo debe ser verdadero o falso' }),
  visiblePublico: z.boolean({ error: 'El campo visiblePublico debe ser verdadero o falso' }),
};

export const crearServicioSchema = z.strictObject(
  {
    ...camposServicio,
    activo: camposServicio.activo.default(true),
    visiblePublico: camposServicio.visiblePublico.default(true),
  },
  { error: errorObjetoEstricto },
);

// PUT: reemplaza los datos editables del servicio (la descripción puede omitirse para dejarla vacía).
export const actualizarServicioSchema = z.strictObject(camposServicio, { error: errorObjetoEstricto });

export const listarServiciosQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  activo: booleanoQuerySchema('El filtro activo').optional(),
  visiblePublico: booleanoQuerySchema('El filtro visiblePublico').optional(),
  orden: z
    .enum(['nombre', 'precio'], { error: 'El orden debe ser nombre o precio' })
    .default('nombre'),
  direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('asc'),
});

export type CrearServicioInput = z.infer<typeof crearServicioSchema>;
export type ActualizarServicioInput = z.infer<typeof actualizarServicioSchema>;
export type ListarServiciosQuery = z.infer<typeof listarServiciosQuerySchema>;
