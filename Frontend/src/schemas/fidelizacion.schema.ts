import { z } from 'zod';
import type { CampanaPayload } from '../types/fidelizacion.types';
import { leerPrecio } from '../utils/moneda';

// Mismas reglas que Backend/src/schemas/fidelizacion.schema.ts. La meta se escribe como texto.
export const CANTIDAD_META_MAXIMA = 100_000;

export const campanaSchema = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(1, { error: 'Escribe el título de la campaña' })
      .min(3, { error: 'El título debe tener al menos 3 caracteres' })
      .max(150, { error: 'El título no puede superar 150 caracteres' }),
    descripcion: z
      .string()
      .trim()
      .min(1, { error: 'Escribe la descripción pública' })
      .min(10, { error: 'La descripción debe tener al menos 10 caracteres' })
      .max(1000, { error: 'La descripción no puede superar 1000 caracteres' }),
    tipoMeta: z.enum(['MONTO', 'CANTIDAD_COMPRAS']),
    valorMeta: z.string(),
    periodicidad: z.enum(['DIA', 'SEMANA', 'MES', 'ANIO', 'RANGO', 'HISTORICO']),
    // Un input de fecha vacío entrega ''.
    fechaInicio: z.string(),
    fechaFin: z.string(),
    alcance: z.enum(['TODO', 'SERVICIOS', 'PRODUCTOS']),
    recompensaDescripcion: z
      .string()
      .trim()
      .min(1, { error: 'Describe la recompensa' })
      .min(3, { error: 'La recompensa debe tener al menos 3 caracteres' })
      .max(255, { error: 'La recompensa no puede superar 255 caracteres' }),
    visiblePublico: z.boolean(),
    activo: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    const fallo = (campo: string, mensaje: string) =>
      contexto.addIssue({ code: 'custom', path: [campo], message: mensaje });

    if (datos.tipoMeta === 'CANTIDAD_COMPRAS') {
      const texto = datos.valorMeta.trim();
      if (!/^\d+$/.test(texto) || Number(texto) < 1) fallo('valorMeta', 'Escribe un número entero desde 1');
      else if (Number(texto) > CANTIDAD_META_MAXIMA) fallo('valorMeta', `La cantidad máxima es ${CANTIDAD_META_MAXIMA}`);
    } else if (leerPrecio(datos.valorMeta) === null) {
      fallo('valorMeta', 'Escribe un monto mayor que cero, con máximo 2 decimales');
    }

    if (datos.periodicidad === 'RANGO') {
      if (!datos.fechaInicio) fallo('fechaInicio', 'El rango necesita una fecha de inicio');
      if (!datos.fechaFin) fallo('fechaFin', 'El rango necesita una fecha de fin');
    }
    if (datos.periodicidad === 'HISTORICO' && datos.fechaFin) {
      fallo('fechaFin', 'Una campaña histórica no tiene fecha de fin');
    }
    if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
      fallo('fechaFin', 'La fecha de fin no puede ser anterior a la fecha de inicio');
    }
  })
  .transform(
    (datos): CampanaPayload => ({
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      tipoMeta: datos.tipoMeta,
      valorMeta: datos.tipoMeta === 'MONTO' ? (leerPrecio(datos.valorMeta) ?? 0) : Number(datos.valorMeta),
      periodicidad: datos.periodicidad,
      fechaInicio: datos.fechaInicio || null,
      fechaFin: datos.periodicidad === 'HISTORICO' ? null : datos.fechaFin || null,
      alcance: datos.alcance,
      recompensaDescripcion: datos.recompensaDescripcion,
      visiblePublico: datos.visiblePublico,
      activo: datos.activo,
    }),
  );

export type CampanaFormularioEntrada = z.input<typeof campanaSchema>;
export type CampanaFormularioSalida = z.output<typeof campanaSchema>;
