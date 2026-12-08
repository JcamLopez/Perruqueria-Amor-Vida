import { z } from 'zod';
import {
  descripcionCatalogoSchema,
  duracionMinutosSchema,
  nombreCatalogoSchema,
  precioCatalogoSchema,
} from './catalogo.schema';

export const MINIMO_SERVICIOS_PAQUETE = 2;

// Mismas reglas que Backend/src/schemas/paquetes.schema.ts.
export const paqueteSchema = z.object({
  nombre: nombreCatalogoSchema('paquete'),
  descripcion: descripcionCatalogoSchema,
  precio: precioCatalogoSchema,
  // Vacío = la suma de la duración de sus servicios.
  duracionMinutos: z.union([z.literal('').transform(() => null), duracionMinutosSchema]),
  activo: z.boolean(),
  visiblePublico: z.boolean(),
  servicioIds: z
    .array(z.number().int().positive())
    .min(MINIMO_SERVICIOS_PAQUETE, { error: `Selecciona al menos ${MINIMO_SERVICIOS_PAQUETE} servicios` }),
});

export type PaqueteFormularioEntrada = z.input<typeof paqueteSchema>;
export type PaqueteFormularioSalida = z.output<typeof paqueteSchema>;
