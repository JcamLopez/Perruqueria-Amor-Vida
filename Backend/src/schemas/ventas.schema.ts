import { z } from 'zod';
import { busquedaQuerySchema, errorObjetoEstricto, idQuerySchema, paginacionQuerySchema } from './comunes.schema.js';

export const CANTIDAD_MAXIMA_PRODUCTO = 999;
export const PRODUCTOS_MAXIMOS = 50;
export const ORDENES_MAXIMAS = 20;

const METODOS = ['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO'] as const;

function idSchema(mensaje: string) {
  return z.number({ error: mensaje }).int({ error: mensaje }).positive({ error: mensaje });
}

// Solo se recibe qué se vende: precios, descuentos y totales se calculan siempre en el servidor.
const productoVendidoSchema = z.strictObject(
  {
    productoId: idSchema('El producto no es válido'),
    cantidad: z
      .number({ error: 'La cantidad debe ser un número' })
      .int({ error: 'La cantidad debe ser un número entero' })
      .min(1, { error: 'La cantidad mínima es 1' })
      .max(CANTIDAD_MAXIMA_PRODUCTO, { error: `La cantidad máxima es ${CANTIDAD_MAXIMA_PRODUCTO}` }),
    promocionId: idSchema('La promoción no es válida').nullable().optional(),
  },
  { error: errorObjetoEstricto },
);

const contenidoVenta = {
  // null u omitido = "Cliente mostrador" (o el dueño de las órdenes que se cobran).
  propietarioId: idSchema('El propietario no es válido').nullable().optional(),
  ordenIds: z
    .array(idSchema('La orden no es válida'), { error: 'Las órdenes deben ser una lista' })
    .max(ORDENES_MAXIMAS, { error: `Una venta admite máximo ${ORDENES_MAXIMAS} órdenes` })
    .refine((ids): boolean => new Set(ids).size === ids.length, { error: 'Hay órdenes repetidas' })
    .default([]),
  productos: z
    .array(productoVendidoSchema, { error: 'Los productos deben ser una lista' })
    .max(PRODUCTOS_MAXIMOS, { error: `Una venta admite máximo ${PRODUCTOS_MAXIMOS} productos` })
    .refine((lineas): boolean => new Set(lineas.map((l) => l.productoId)).size === lineas.length, {
      error: 'Hay productos repetidos: usa la cantidad en una sola línea',
    })
    .default([]),
};

const MENSAJE_VENTA_VACIA = 'Agrega al menos una orden o un producto';

const tieneContenido = (venta: { ordenIds: number[]; productos: unknown[] }): boolean =>
  venta.ordenIds.length + venta.productos.length > 0;

export const cotizarVentaSchema = z
  .strictObject(contenidoVenta, { error: errorObjetoEstricto })
  .refine(tieneContenido, { path: ['productos'], error: MENSAJE_VENTA_VACIA });

export const crearVentaSchema = z
  .strictObject(
    {
      ...contenidoVenta,
      metodoPago: z.enum(METODOS, { error: 'Selecciona el método de pago' }),
      notas: z
        .string({ error: 'Las notas deben ser texto' })
        .trim()
        .max(500, { error: 'Las notas no pueden superar 500 caracteres' })
        .transform((valor) => (valor === '' ? null : valor))
        .nullable()
        .optional(),
      // Total que vio quien cobra: si ya no coincide, la venta no se registra.
      totalEsperado: z
        .number({ error: 'El total esperado debe ser un número' })
        .min(0, { error: 'El total esperado no puede ser negativo' }),
    },
    { error: errorObjetoEstricto },
  )
  .refine(tieneContenido, { path: ['productos'], error: MENSAJE_VENTA_VACIA });

function diaQuerySchema(etiqueta: string) {
  return z.iso.date({ error: `${etiqueta} debe tener formato AAAA-MM-DD` }).optional();
}

export const listarVentasQuerySchema = paginacionQuerySchema
  .extend({
    busqueda: busquedaQuerySchema,
    desde: diaQuerySchema('La fecha inicial'),
    hasta: diaQuerySchema('La fecha final'),
    metodoPago: z.enum(METODOS, { error: 'El método de pago no es válido' }).optional(),
    cliente: z.enum(['propietario', 'mostrador'], { error: 'El tipo de cliente no es válido' }).optional(),
    propietarioId: idQuerySchema('El propietario').optional(),
    direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('desc'),
  })
  .refine((consulta) => !consulta.desde || !consulta.hasta || consulta.desde <= consulta.hasta, {
    path: ['hasta'],
    error: 'La fecha final no puede ser anterior a la inicial',
  });

export const buscarPropietariosVentaQuerySchema = z.object({
  busqueda: busquedaQuerySchema,
  propietarioId: idQuerySchema('El propietario').optional(),
});

export const buscarProductosVentaQuerySchema = z.object({ busqueda: busquedaQuerySchema });

export const ordenesPendientesQuerySchema = z
  .object({
    propietarioId: idQuerySchema('El propietario').optional(),
    ordenId: idQuerySchema('La orden').optional(),
  })
  .refine((consulta) => consulta.propietarioId !== undefined || consulta.ordenId !== undefined, {
    path: ['propietarioId'],
    error: 'Indica el propietario o la orden',
  });

export type CotizarVentaInput = z.infer<typeof cotizarVentaSchema>;
export type CrearVentaInput = z.infer<typeof crearVentaSchema>;
export type ProductoVendidoInput = z.infer<typeof productoVendidoSchema>;
export type ListarVentasQuery = z.infer<typeof listarVentasQuerySchema>;
export type BuscarPropietariosVentaQuery = z.infer<typeof buscarPropietariosVentaQuerySchema>;
export type BuscarProductosVentaQuery = z.infer<typeof buscarProductosVentaQuerySchema>;
export type OrdenesPendientesQuery = z.infer<typeof ordenesPendientesQuerySchema>;
