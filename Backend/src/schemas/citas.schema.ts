import { z } from 'zod';
import { CIERRE_FRANJA, DIAS_MAXIMOS_ANTICIPACION, horaDeNegocio } from '../utils/citas.js';
import { diaDeNegocio } from '../utils/promociones.js';
import { busquedaQuerySchema, errorObjetoEstricto, paginacionQuerySchema } from './comunes.schema.js';
import { documentoSchema, normalizarTelefono } from './propietarios.schema.js';

export const ESTADOS_CITA = ['PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA'] as const;
const FRANJAS = ['MANANA', 'TARDE'] as const;

const texto = (nombre: string, minimo: number, maximo: number) =>
  z
    .string({ error: `${nombre} es obligatorio` })
    .trim()
    .min(minimo, { error: `${nombre} debe tener al menos ${minimo} caracteres` })
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` });

const textoOpcional = (nombre: string, maximo: number) =>
  z
    .string({ error: `${nombre} debe ser texto` })
    .trim()
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` })
    .nullish()
    .transform((valor) => valor || null);

const idSchema = (mensaje: string) => z.number({ error: mensaje }).int({ error: mensaje }).positive({ error: mensaje });

const franjaSchema = z.enum(FRANJAS, { error: 'La franja debe ser MANANA o TARDE' });

const horaSchema = z
  .string({ error: 'La hora debe ser texto' })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: 'La hora debe tener formato HH:mm' })
  .nullish()
  .transform((valor) => valor ?? null);

const notasSchema = textoOpcional('Las notas internas', 1000);

const fechaSchema = z.iso.date({ error: 'La fecha debe tener formato AAAA-MM-DD' });

// Desde hoy (hora de Colombia) y hasta el máximo de anticipación; la franja de hoy no puede haber pasado.
function validarFechaYFranja(
  datos: { fechaSolicitada: string; franja: (typeof FRANJAS)[number] },
  contexto: z.RefinementCtx,
): void {
  const hoy = diaDeNegocio();
  const limite = diaDeNegocio(new Date(Date.now() + DIAS_MAXIMOS_ANTICIPACION * 86_400_000));
  if (datos.fechaSolicitada < hoy) {
    contexto.addIssue({ code: 'custom', path: ['fechaSolicitada'], message: 'Elige hoy o una fecha posterior' });
  } else if (datos.fechaSolicitada > limite) {
    contexto.addIssue({
      code: 'custom',
      path: ['fechaSolicitada'],
      message: `Puedes agendar con máximo ${DIAS_MAXIMOS_ANTICIPACION} días de anticipación`,
    });
  } else if (datos.fechaSolicitada === hoy && horaDeNegocio() >= CIERRE_FRANJA[datos.franja]) {
    contexto.addIssue({ code: 'custom', path: ['franja'], message: 'Esa franja de hoy ya pasó. Elige otra o un día posterior' });
  }
}

export const crearCitaPublicaSchema = z
  .strictObject(
    {
      nombreCliente: texto('Tu nombre', 3, 120),
      telefono: z
        .string({ error: 'El WhatsApp es obligatorio' })
        .transform(normalizarTelefono)
        .pipe(z.string().regex(/^\d{10}$/, { error: 'El WhatsApp debe tener 10 dígitos' })),
      documentoCliente: documentoSchema.nullish().transform((valor) => valor ?? null),
      nombreMascota: texto('El nombre de la mascota', 2, 60),
      especie: z.enum(['PERRO', 'GATO'], { error: 'La especie debe ser PERRO o GATO' }),
      tamano: z.enum(['PEQUENO', 'MEDIANO', 'GRANDE'], { error: 'El tamaño debe ser PEQUENO, MEDIANO o GRANDE' }),
      observaciones: textoOpcional('Las observaciones', 500),
      servicioIds: z
        .array(idSchema('El servicio no es válido'), { error: 'Los servicios deben ser una lista' })
        .max(10, { error: 'Elige máximo 10 servicios' })
        .refine((ids) => new Set(ids).size === ids.length, { error: 'Hay servicios repetidos' })
        .default([]),
      paqueteId: idSchema('El paquete no es válido').nullish().transform((valor) => valor ?? null),
      fechaSolicitada: fechaSchema,
      franja: franjaSchema,
      // Trampa para bots: el formulario la oculta; una persona nunca la llena.
      sitioWeb: z.string().max(200).optional(),
    },
    { error: errorObjetoEstricto },
  )
  .superRefine((datos, contexto) => {
    const hayServicios = datos.servicioIds.length > 0;
    if (hayServicios === (datos.paqueteId !== null)) {
      contexto.addIssue({
        code: 'custom',
        path: ['servicioIds'],
        message: 'Elige uno o varios servicios, o un paquete (no ambos)',
      });
    }
    validarFechaYFranja(datos, contexto);
  });

export const accionCitaSchema = z.discriminatedUnion(
  'accion',
  [
    z.strictObject(
      { accion: z.literal('CONFIRMAR'), horaConfirmada: horaSchema, notasInternas: notasSchema.optional() },
      { error: errorObjetoEstricto },
    ),
    z
      .strictObject(
        {
          accion: z.literal('REPROGRAMAR'),
          fechaSolicitada: fechaSchema,
          franja: franjaSchema,
          horaConfirmada: horaSchema,
          notasInternas: notasSchema.optional(),
        },
        { error: errorObjetoEstricto },
      )
      .superRefine(validarFechaYFranja),
    z.strictObject({ accion: z.literal('CANCELAR'), notasInternas: notasSchema.optional() }, { error: errorObjetoEstricto }),
    z.strictObject({ accion: z.literal('ATENDER'), notasInternas: notasSchema.optional() }, { error: errorObjetoEstricto }),
    z.strictObject({ accion: z.literal('NOTAS'), notasInternas: notasSchema }, { error: errorObjetoEstricto }),
  ],
  { error: 'La acción debe ser CONFIRMAR, REPROGRAMAR, CANCELAR, ATENDER o NOTAS' },
);

export const listarCitasQuerySchema = paginacionQuerySchema
  .extend({
    busqueda: busquedaQuerySchema,
    estado: z.enum(ESTADOS_CITA, { error: 'El estado no es válido' }).optional(),
    desde: fechaSchema.optional(),
    hasta: fechaSchema.optional(),
    direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('asc'),
  })
  .refine((consulta) => !consulta.desde || !consulta.hasta || consulta.desde <= consulta.hasta, {
    path: ['hasta'],
    error: 'La fecha final no puede ser anterior a la inicial',
  });

export type CrearCitaPublicaInput = z.infer<typeof crearCitaPublicaSchema>;
export type AccionCitaInput = z.infer<typeof accionCitaSchema>;
export type ListarCitasQuery = z.infer<typeof listarCitasQuerySchema>;
