import { z } from 'zod';
import { aMinutos } from '../utils/agenda.js';
import { errorObjetoEstricto } from './comunes.schema.js';
import { documentoSchema, normalizarTelefono } from './propietarios.schema.js';
import { crearUsuarioSchema, restablecerPasswordSchema } from './usuarios.schema.js';

const horaSchema = z
  .string({ error: 'La hora debe ser texto' })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: 'La hora debe tener formato HH:mm' });

const horaOpcionalSchema = horaSchema.nullish().transform((valor) => valor ?? null);

const textoOpcional = (nombre: string, maximo: number) =>
  z
    .string({ error: `${nombre} debe ser texto` })
    .trim()
    .max(maximo, { error: `${nombre} no puede superar ${maximo} caracteres` })
    .nullish()
    .transform((valor) => valor || null);

const jornadaSchema = z
  .strictObject(
    {
      diaSemana: z
        .number({ error: 'El día debe ser un número de 1 (lunes) a 7 (domingo)' })
        .int({ error: 'El día debe ser un número de 1 (lunes) a 7 (domingo)' })
        .min(1, { error: 'El día debe ser un número de 1 (lunes) a 7 (domingo)' })
        .max(7, { error: 'El día debe ser un número de 1 (lunes) a 7 (domingo)' }),
      horaInicio: horaSchema,
      horaFin: horaSchema,
      almuerzoInicio: horaOpcionalSchema,
      almuerzoFin: horaOpcionalSchema,
    },
    { error: errorObjetoEstricto },
  )
  .superRefine((jornada, contexto) => {
    const inicio = aMinutos(jornada.horaInicio);
    const fin = aMinutos(jornada.horaFin);
    if (fin <= inicio) {
      contexto.addIssue({ code: 'custom', path: ['horaFin'], message: 'La salida debe ser posterior a la entrada' });
    }
    if ((jornada.almuerzoInicio === null) !== (jornada.almuerzoFin === null)) {
      contexto.addIssue({ code: 'custom', path: ['almuerzoFin'], message: 'Indica el inicio y el fin del almuerzo' });
      return;
    }
    if (jornada.almuerzoInicio && jornada.almuerzoFin) {
      const almuerzoInicio = aMinutos(jornada.almuerzoInicio);
      const almuerzoFin = aMinutos(jornada.almuerzoFin);
      if (almuerzoFin <= almuerzoInicio || almuerzoInicio < inicio || almuerzoFin > fin) {
        contexto.addIssue({
          code: 'custom',
          path: ['almuerzoInicio'],
          message: 'El almuerzo debe quedar dentro de la jornada y terminar después de empezar',
        });
      }
    }
  });

export const horarioSchema = z
  .array(jornadaSchema, { error: 'El horario debe ser una lista de días' })
  .max(7, { error: 'El horario tiene como máximo 7 días' })
  .refine((dias) => new Set(dias.map((dia) => dia.diaSemana)).size === dias.length, {
    error: 'Cada día de la semana puede aparecer una sola vez',
  });

// Datos privados y perfil público (los datos de acceso van en la cuenta de Usuario).
const camposPerfil = {
  documento: documentoSchema,
  telefono: z
    .string({ error: 'El teléfono es obligatorio' })
    .transform(normalizarTelefono)
    .pipe(z.string().regex(/^\d{10}$/, { error: 'El teléfono debe tener exactamente 10 dígitos' })),
  nombrePublico: z
    .string({ error: 'El nombre visible es obligatorio' })
    .trim()
    .min(2, { error: 'El nombre visible debe tener al menos 2 caracteres' })
    .max(60, { error: 'El nombre visible no puede superar 60 caracteres' }),
  especialidad: textoOpcional('La especialidad', 100),
  descripcion: textoOpcional('La descripción', 300),
  atiendeCitas: z.boolean({ error: 'atiendeCitas debe ser verdadero o falso' }).default(true),
};

// Trabajador nuevo: crea su cuenta de acceso (misma validación que un usuario) con perfil y horario.
export const crearTrabajadorSchema = z.strictObject(
  { ...crearUsuarioSchema.shape, ...camposPerfil, horarios: horarioSchema.default([]) },
  { error: errorObjetoEstricto },
);

// Convierte en trabajador a un usuario que ya existe (sin duplicar su cuenta).
export const vincularTrabajadorSchema = z.strictObject(
  {
    usuarioId: z
      .number({ error: 'Selecciona el usuario' })
      .int({ error: 'Selecciona el usuario' })
      .positive({ error: 'Selecciona el usuario' }),
    ...camposPerfil,
    horarios: horarioSchema.default([]),
  },
  { error: errorObjetoEstricto },
);

// PUT: datos de la cuenta (sin contraseña) y del perfil.
export const actualizarTrabajadorSchema = z.strictObject(
  {
    nombreCompleto: crearUsuarioSchema.shape.nombreCompleto,
    correo: crearUsuarioSchema.shape.correo,
    rolId: crearUsuarioSchema.shape.rolId,
    ...camposPerfil,
  },
  { error: errorObjetoEstricto },
);

export const actualizarHorarioSchema = z.strictObject({ horarios: horarioSchema }, { error: errorObjetoEstricto });

export const restablecerPasswordTrabajadorSchema = restablecerPasswordSchema;

export type CrearTrabajadorInput = z.infer<typeof crearTrabajadorSchema>;
export type VincularTrabajadorInput = z.infer<typeof vincularTrabajadorSchema>;
export type ActualizarTrabajadorInput = z.infer<typeof actualizarTrabajadorSchema>;
export type JornadaInput = z.infer<typeof jornadaSchema>;
