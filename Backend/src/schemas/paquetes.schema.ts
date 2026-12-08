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

export const MINIMO_SERVICIOS_PAQUETE = 2;

const servicioIdsSchema = z
  .array(
    z
      .number({ error: 'Cada servicio debe identificarse con un número' })
      .int({ error: 'Cada servicio debe identificarse con un número entero' })
      .positive({ error: 'El identificador del servicio debe ser mayor que cero' }),
    { error: 'La lista de servicios es obligatoria' },
  )
  .min(MINIMO_SERVICIOS_PAQUETE, { error: `Un paquete debe incluir al menos ${MINIMO_SERVICIOS_PAQUETE} servicios` })
  .refine((ids) => new Set(ids).size === ids.length, { error: 'No puedes repetir servicios en el paquete' });

const camposPaquete = {
  nombre: nombreCatalogoSchema,
  descripcion: descripcionCatalogoSchema,
  precio: precioCatalogoSchema,
  // Opcional: al crear toma el valor por defecto y al editar se conserva si no se envía.
  duracionMinutos: duracionMinutosSchema.nullable().optional(),
  activo: activoSchema,
  visiblePublico: visiblePublicoSchema,
  servicioIds: servicioIdsSchema,
};

export const crearPaqueteSchema = z.strictObject(
  {
    ...camposPaquete,
    activo: activoSchema.default(true),
    visiblePublico: visiblePublicoSchema.default(true),
  },
  { error: errorObjetoEstricto },
);

// PUT: reemplaza los datos editables y la lista completa de servicios incluidos.
export const actualizarPaqueteSchema = z.strictObject(camposPaquete, { error: errorObjetoEstricto });

export const listarPaquetesQuerySchema = listarCatalogoQuerySchema;

export type CrearPaqueteInput = z.infer<typeof crearPaqueteSchema>;
export type ActualizarPaqueteInput = z.infer<typeof actualizarPaqueteSchema>;
export type ListarPaquetesQuery = z.infer<typeof listarPaquetesQuerySchema>;
