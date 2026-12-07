import { z } from 'zod';
import { CANTIDAD_MAXIMA_PRODUCTO } from '../config/ventas';

// Mismas reglas que el schema de ventas del Backend.

// Mensaje de error de la cantidad escrita, o null si es válida.
export function errorDeCantidad(valor: string, stock: number): string | null {
  if (!/^\d+$/.test(valor.trim()) || Number(valor) < 1) return 'Escribe una cantidad entera desde 1';
  if (Number(valor) > CANTIDAD_MAXIMA_PRODUCTO) return `La cantidad máxima es ${CANTIDAD_MAXIMA_PRODUCTO}`;
  if (Number(valor) > stock) return `Solo hay ${stock} disponibles`;
  return null;
}

const lineaProductoSchema = z
  .object({
    productoId: z.number(),
    cantidad: z.string(),
    stock: z.number(),
    // '' = sin promoción.
    promocionId: z.string(),
  })
  .superRefine((linea, contexto) => {
    const mensaje = errorDeCantidad(linea.cantidad, linea.stock);
    if (mensaje) contexto.addIssue({ code: 'custom', path: ['cantidad'], message: mensaje });
  });

export const cajaSchema = z.object({
  cliente: z
    .object({ mostrador: z.boolean(), propietarioId: z.number().nullable() })
    .refine((cliente): boolean => cliente.mostrador || cliente.propietarioId !== null, {
      path: ['propietarioId'],
      error: 'Selecciona el propietario o activa «Cliente mostrador»',
    }),
  ordenIds: z.array(z.number()),
  productos: z.array(lineaProductoSchema),
  metodoPago: z
    .enum(['', 'EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO'])
    .refine((valor): boolean => valor !== '', { error: 'Selecciona el método de pago' }),
  notas: z
    .string()
    .trim()
    .max(500, { error: 'Las notas no pueden superar 500 caracteres' })
    .transform((valor) => (valor === '' ? null : valor)),
});

export type CajaEntrada = z.input<typeof cajaSchema>;
export type CajaSalida = z.output<typeof cajaSchema>;
