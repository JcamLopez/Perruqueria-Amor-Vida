import { z } from 'zod';
import { diaDeNegocio } from '../utils/promociones.js';
import { errorObjetoEstricto } from './comunes.schema.js';

export const CATEGORIAS_GANADOR = ['SEMANAL', 'MENSUAL', 'ANUAL', 'RETO'] as const;

const textoObligatorio = (nombre: string, minimo: number, maximo: number) =>
  z
    .string({ error: `${nombre} es obligatorio` })
    .trim()
    .min(minimo, { error: `${nombre} debe tener al menos ${minimo} caracteres` })
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` });

const textoOpcional = (nombre: string, maximo: number) =>
  z
    .string({ error: `${nombre} debe ser un texto` })
    .trim()
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` })
    .nullish()
    .transform((valor) => valor || null);

const visibleSchema = z.boolean({ error: 'El campo visiblePublico debe ser verdadero o falso' });

const camposComunes = {
  nombreGanador: textoObligatorio('El nombre del ganador', 2, 80),
  nombreMascota: textoOpcional('El nombre de la mascota', 60),
  premio: textoObligatorio('El premio', 3, 255),
  categoriaPeriodo: z.enum(CATEGORIAS_GANADOR, { error: 'El periodo debe ser SEMANAL, MENSUAL, ANUAL o RETO' }),
  etiquetaPeriodo: textoOpcional('La etiqueta del periodo', 60),
  campanaId: z
    .number({ error: 'La campaña debe ser un número' })
    .int()
    .positive()
    .nullish()
    .transform((valor) => valor ?? null),
  mensaje: textoOpcional('El mensaje', 500),
  // Día calendario AAAA-MM-DD; sin valor se usa el día de hoy del negocio.
  fechaEntrega: z.iso
    .date({ error: 'La fecha de entrega no es válida' })
    .refine((dia) => dia <= diaDeNegocio(), { error: 'La fecha de entrega no puede ser futura' })
    .optional(),
  visiblePublico: visibleSchema.optional(),
  // Omitido: no cambia. null: sin límite. Puede ser una fecha ya pasada (publicación expirada).
  visibleHasta: z.iso.date({ error: 'La fecha límite no es válida' }).nullable().optional(),
};

export const crearGanadorSchema = z.strictObject(
  {
    ...camposComunes,
    autorizacionCliente: z.literal(true, {
      error: 'Confirma que el cliente autorizó publicar su nombre y foto',
    }),
  },
  { error: errorObjetoEstricto },
);

// La autorización se registra al crear; si el cliente la retira, la publicación se oculta o elimina.
export const actualizarGanadorSchema = z.strictObject(camposComunes, { error: errorObjetoEstricto });

export type CrearGanadorInput = z.infer<typeof crearGanadorSchema>;
export type ActualizarGanadorInput = z.infer<typeof actualizarGanadorSchema>;
