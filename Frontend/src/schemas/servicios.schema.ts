import { z } from 'zod';
import {
  descripcionCatalogoSchema,
  duracionMinutosSchema,
  nombreCatalogoSchema,
  precioCatalogoSchema,
} from './catalogo.schema';

// Mismas reglas que Backend/src/schemas/servicios.schema.ts.
export const servicioSchema = z.object({
  nombre: nombreCatalogoSchema('servicio'),
  descripcion: descripcionCatalogoSchema,
  precio: precioCatalogoSchema,
  duracionMinutos: duracionMinutosSchema,
  activo: z.boolean(),
  visiblePublico: z.boolean(),
});

export type ServicioFormularioEntrada = z.input<typeof servicioSchema>;
export type ServicioFormularioSalida = z.output<typeof servicioSchema>;
