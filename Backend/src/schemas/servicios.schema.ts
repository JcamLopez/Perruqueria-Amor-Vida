import { z } from 'zod';
import {
  activoSchema,
  descripcionCatalogoSchema,
  duracionMinutosSchema,
  listarCatalogoQuerySchema,
  nombreCatalogoSchema,
  precioCatalogoSchema,
  visiblePublicoSchema,
} from './catalogo.schema.js';
import { errorObjetoEstricto } from './comunes.schema.js';

const camposServicio = {
  nombre: nombreCatalogoSchema,
  descripcion: descripcionCatalogoSchema,
  precio: precioCatalogoSchema,
  // Opcional: al crear toma el valor por defecto y al editar se conserva si no se envía.
  duracionMinutos: duracionMinutosSchema.optional(),
  activo: activoSchema,
  visiblePublico: visiblePublicoSchema,
};

export const crearServicioSchema = z.strictObject(
  {
    ...camposServicio,
    activo: activoSchema.default(true),
    visiblePublico: visiblePublicoSchema.default(true),
  },
  { error: errorObjetoEstricto },
);

// PUT: reemplaza los datos editables del servicio (la descripción puede omitirse para dejarla vacía).
export const actualizarServicioSchema = z.strictObject(camposServicio, { error: errorObjetoEstricto });

export const listarServiciosQuerySchema = listarCatalogoQuerySchema;

export type CrearServicioInput = z.infer<typeof crearServicioSchema>;
export type ActualizarServicioInput = z.infer<typeof actualizarServicioSchema>;
export type ListarServiciosQuery = z.infer<typeof listarServiciosQuerySchema>;
