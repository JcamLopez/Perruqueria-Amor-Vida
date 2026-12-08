import { z } from 'zod';
import { busquedaQuerySchema, errorObjetoEstricto, idQuerySchema, paginacionQuerySchema } from './comunes.schema.js';

export const CANTIDAD_MAXIMA = 10;
const ITEMS_MAXIMOS = 30;

const ESTADOS = ['PENDIENTE', 'EN_PROCESO', 'FINALIZADO', 'CANCELADO'] as const;

function idSchema(mensaje: string) {
  return z.number({ error: mensaje }).int({ error: mensaje }).positive({ error: mensaje });
}

// Solo se recibe qué se pide: precios, descuentos y totales se calculan siempre en el servidor.
const itemSchema = z.strictObject(
  {
    tipo: z.enum(['SERVICIO', 'PAQUETE'], { error: 'El tipo de ítem debe ser SERVICIO o PAQUETE' }),
    id: idSchema('El ítem no es válido'),
    cantidad: z
      .number({ error: 'La cantidad debe ser un número' })
      .int({ error: 'La cantidad debe ser un número entero' })
      .min(1, { error: 'La cantidad mínima es 1' })
      .max(CANTIDAD_MAXIMA, { error: `La cantidad máxima es ${CANTIDAD_MAXIMA}` })
      .default(1),
    promocionId: idSchema('La promoción no es válida').nullable().optional(),
  },
  { error: errorObjetoEstricto },
);

const itemsSchema = z
  .array(itemSchema, { error: 'Agrega al menos un servicio o paquete' })
  .min(1, { error: 'Agrega al menos un servicio o paquete' })
  .max(ITEMS_MAXIMOS, { error: `Una orden admite máximo ${ITEMS_MAXIMOS} ítems` });

const mensajeFecha = 'La fecha de atención debe ser una fecha y hora ISO con zona horaria';
const fechaAtencionSchema = z.iso
  .datetime({ offset: true, error: mensajeFecha })
  .transform((valor) => new Date(valor));

const observacionesSchema = z
  .string({ error: 'Las observaciones deben ser texto' })
  .trim()
  .max(2000, { error: 'Las observaciones no pueden superar 2000 caracteres' })
  .transform((valor) => (valor === '' ? null : valor))
  .nullable()
  .optional();

export const crearOrdenSchema = z.strictObject(
  {
    mascotaId: idSchema('Selecciona la mascota'),
    fechaAtencion: fechaAtencionSchema.optional(),
    observaciones: observacionesSchema,
    items: itemsSchema,
    // Cita de la que nace la orden: queda vinculada y atendida.
    citaId: idSchema('La cita no es válida').optional(),
  },
  { error: errorObjetoEstricto },
);

// PUT: reemplaza ítems y observaciones; la fecha omitida se conserva. La mascota no cambia.
export const actualizarOrdenSchema = z.strictObject(
  { fechaAtencion: fechaAtencionSchema.optional(), observaciones: observacionesSchema, items: itemsSchema },
  { error: errorObjetoEstricto },
);

// Vista previa sin guardar. Con ordenId respeta los precios congelados de esa orden.
export const cotizarOrdenSchema = z.strictObject(
  {
    ordenId: idSchema('La orden no es válida').optional(),
    fechaAtencion: fechaAtencionSchema.optional(),
    items: itemsSchema,
  },
  { error: errorObjetoEstricto },
);

export const cambiarEstadoOrdenSchema = z.strictObject(
  { estado: z.enum(ESTADOS, { error: 'El estado no es válido' }) },
  { error: errorObjetoEstricto },
);

function diaQuerySchema(etiqueta: string) {
  return z.iso.date({ error: `${etiqueta} debe tener formato AAAA-MM-DD` }).optional();
}

export const listarOrdenesQuerySchema = paginacionQuerySchema
  .extend({
    busqueda: busquedaQuerySchema,
    estado: z.enum(ESTADOS, { error: 'El estado no es válido' }).optional(),
    desde: diaQuerySchema('La fecha inicial'),
    hasta: diaQuerySchema('La fecha final'),
    mascotaId: idQuerySchema('La mascota').optional(),
    propietarioId: idQuerySchema('El propietario').optional(),
    direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('desc'),
  })
  .refine((consulta) => !consulta.desde || !consulta.hasta || consulta.desde <= consulta.hasta, {
    path: ['hasta'],
    error: 'La fecha final no puede ser anterior a la inicial',
  });

export const buscarMascotasOrdenQuerySchema = z.object({
  busqueda: busquedaQuerySchema,
  mascotaId: idQuerySchema('La mascota').optional(),
});

export const catalogoOrdenQuerySchema = z.object({
  fechaAtencion: fechaAtencionSchema.optional(),
});

export const historialQuerySchema = paginacionQuerySchema;

export type ItemOrdenInput = z.infer<typeof itemSchema>;
export type CrearOrdenInput = z.infer<typeof crearOrdenSchema>;
export type ActualizarOrdenInput = z.infer<typeof actualizarOrdenSchema>;
export type CotizarOrdenInput = z.infer<typeof cotizarOrdenSchema>;
export type CambiarEstadoOrdenInput = z.infer<typeof cambiarEstadoOrdenSchema>;
export type ListarOrdenesQuery = z.infer<typeof listarOrdenesQuerySchema>;
export type BuscarMascotasOrdenQuery = z.infer<typeof buscarMascotasOrdenQuerySchema>;
export type CatalogoOrdenQuery = z.infer<typeof catalogoOrdenQuerySchema>;
export type HistorialQuery = z.infer<typeof historialQuerySchema>;
