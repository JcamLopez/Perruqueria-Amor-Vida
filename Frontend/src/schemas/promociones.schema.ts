import { z } from 'zod';
import type { PromocionPayload } from '../types/promociones.types';
import { leerPrecio } from '../utils/moneda';
import { descripcionCatalogoSchema } from './catalogo.schema';

// Mismas reglas que Backend/src/schemas/promociones.schema.ts. El valor se escribe como texto.
export const promocionSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: 'Escribe el nombre de la promoción' })
      .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
      .max(120, { error: 'El nombre no puede superar 120 caracteres' }),
    descripcion: descripcionCatalogoSchema,
    tipoDescuento: z.enum(['PORCENTAJE', 'PRECIO_FIJO', 'DOS_POR_UNO']),
    valor: z.string(),
    aplicaA: z.enum(['SERVICIO', 'PAQUETE', 'PRODUCTO', 'GENERAL']),
    referenciaId: z.number().int().positive().nullable(),
    // Un input de fecha vacío entrega ''.
    fechaInicio: z.string(),
    fechaFin: z.string(),
    activo: z.boolean(),
    visiblePublico: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    const fallo = (campo: string, mensaje: string) =>
      contexto.addIssue({ code: 'custom', path: [campo], message: mensaje });

    if (datos.tipoDescuento !== 'DOS_POR_UNO') {
      const valor = leerPrecio(datos.valor);
      if (valor === null) {
        fallo('valor', 'Escribe un número mayor que cero, con máximo 2 decimales');
      } else if (datos.tipoDescuento === 'PORCENTAJE' && valor > 100) {
        fallo('valor', 'El porcentaje no puede ser mayor que 100');
      }
    }
    if (datos.aplicaA === 'GENERAL' && datos.tipoDescuento !== 'PORCENTAJE') {
      fallo('aplicaA', 'Solo las promociones de porcentaje pueden aplicar a todo el negocio');
    }
    if (datos.aplicaA !== 'GENERAL' && datos.referenciaId === null) {
      fallo('referenciaId', 'Selecciona a qué aplica la promoción');
    }
    if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
      fallo('fechaFin', 'La fecha de fin no puede ser anterior a la fecha de inicio');
    }
  })
  .transform(
    (datos): PromocionPayload => ({
      ...datos,
      valor: datos.tipoDescuento === 'DOS_POR_UNO' ? null : leerPrecio(datos.valor),
      referenciaId: datos.aplicaA === 'GENERAL' ? null : datos.referenciaId,
      fechaInicio: datos.fechaInicio || null,
      fechaFin: datos.fechaFin || null,
    }),
  );

export type PromocionFormularioEntrada = z.input<typeof promocionSchema>;
export type PromocionFormularioSalida = z.output<typeof promocionSchema>;
