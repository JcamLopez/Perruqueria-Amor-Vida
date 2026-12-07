import { z } from 'zod';
import { diasEntre, RANGO_MAXIMO_DIAS } from '../utils/dashboard.js';
import { esDiaDeCalendario } from './promociones.schema.js';

function diaQuerySchema(etiqueta: string) {
  const mensaje = `${etiqueta} debe ser una fecha válida con formato AAAA-MM-DD`;
  return z
    .string({ error: mensaje })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: mensaje, abort: true })
    .refine(esDiaDeCalendario, { error: mensaje })
    .optional();
}

export const resumenQuerySchema = z
  .object({
    periodo: z
      .enum(['dia', 'semana', 'mes', 'anio', 'rango'], {
        error: 'El periodo debe ser dia, semana, mes, anio o rango',
      })
      .default('dia'),
    desde: diaQuerySchema('La fecha desde'),
    hasta: diaQuerySchema('La fecha hasta'),
  })
  .superRefine((datos, contexto) => {
    const fallo = (campo: string, mensaje: string) =>
      contexto.addIssue({ code: 'custom', path: [campo], message: mensaje });

    if (datos.periodo !== 'rango') {
      if (datos.desde) fallo('desde', 'Solo el periodo «rango» admite fecha desde');
      if (datos.hasta) fallo('hasta', 'Solo el periodo «rango» admite fecha hasta');
      return;
    }
    if (!datos.desde) fallo('desde', 'El rango necesita la fecha desde');
    if (!datos.hasta) fallo('hasta', 'El rango necesita la fecha hasta');
    if (!datos.desde || !datos.hasta) return;
    if (datos.hasta < datos.desde) {
      fallo('hasta', 'La fecha hasta no puede ser anterior a la fecha desde');
    } else if (diasEntre(datos.desde, datos.hasta) > RANGO_MAXIMO_DIAS) {
      fallo('hasta', 'El rango no puede superar 5 años');
    }
  });

export type ResumenQuery = z.infer<typeof resumenQuerySchema>;
