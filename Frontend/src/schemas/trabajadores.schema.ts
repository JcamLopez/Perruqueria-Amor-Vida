import { z } from 'zod';
import type { Jornada } from '../types/trabajadores.types';

// Mismas reglas que Backend/src/schemas/trabajadores.schema.ts (el servidor vuelve a validar todo).

const textoOpcional = (maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, { error: `Máximo ${maximo} caracteres` })
    .transform((valor) => valor || null);

export const perfilTrabajadorSchema = z.object({
  documento: z
    .string()
    .transform((valor) => valor.replace(/[\s.-]+/g, ''))
    .pipe(z.string().regex(/^\d{6,10}$/, { error: 'El documento debe tener entre 6 y 10 dígitos' })),
  telefono: z
    .string()
    .transform((valor) => valor.replace(/[\s()-]+/g, ''))
    .pipe(z.string().regex(/^\d{10}$/, { error: 'El teléfono debe tener 10 dígitos' })),
  nombrePublico: z
    .string()
    .trim()
    .min(2, { error: 'Escribe el nombre que verán los clientes' })
    .max(60, { error: 'Máximo 60 caracteres' }),
  especialidad: textoOpcional(100),
  descripcion: textoOpcional(300),
  atiendeCitas: z.boolean(),
});

const cuentaSchema = z.object({
  nombreCompleto: z
    .string()
    .trim()
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(120, { error: 'Máximo 120 caracteres' }),
  correo: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el correo' })
    .max(120, { error: 'Máximo 120 caracteres' })
    .pipe(z.email({ error: 'El correo no es válido' })),
  rolId: z.number({ error: 'Selecciona un rol' }).int({ error: 'Selecciona un rol' }).positive({ error: 'Selecciona un rol' }),
});

// Un solo formulario: cuenta nueva, usuario existente o edición; las reglas dependen del modo.
export const trabajadorFormSchema = z
  .object({
    modo: z.enum(['NUEVO', 'VINCULAR', 'EDITAR']),
    nombreCompleto: z.string(),
    correo: z.string(),
    rolId: z.number().optional(),
    password: z.string(),
    confirmarPassword: z.string(),
    usuarioId: z.string(),
    documento: z.string(),
    telefono: z.string(),
    nombrePublico: z.string(),
    especialidad: z.string(),
    descripcion: z.string(),
    atiendeCitas: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    const agregar = (resultado: z.ZodSafeParseResult<unknown>) => {
      if (resultado.success) return;
      for (const issue of resultado.error.issues) {
        contexto.addIssue({ code: 'custom', path: issue.path, message: issue.message });
      }
    };
    agregar(perfilTrabajadorSchema.safeParse(datos));
    if (datos.modo === 'VINCULAR') {
      if (!datos.usuarioId) contexto.addIssue({ code: 'custom', path: ['usuarioId'], message: 'Selecciona el usuario' });
      return;
    }
    agregar(cuentaSchema.safeParse(datos));
    if (datos.modo === 'NUEVO') {
      if (datos.password.length < 8) {
        contexto.addIssue({ code: 'custom', path: ['password'], message: 'La contraseña debe tener al menos 8 caracteres' });
      } else if (datos.password.length > 72) {
        contexto.addIssue({ code: 'custom', path: ['password'], message: 'Máximo 72 caracteres' });
      }
      if (datos.password !== datos.confirmarPassword) {
        contexto.addIssue({ code: 'custom', path: ['confirmarPassword'], message: 'Las contraseñas no coinciden' });
      }
    }
  });

export type TrabajadorFormulario = z.input<typeof trabajadorFormSchema>;

// Separa el formulario en lo que espera cada endpoint (ya validado).
export function extraerPerfil(datos: TrabajadorFormulario) {
  return perfilTrabajadorSchema.parse(datos);
}

export function extraerCuenta(datos: TrabajadorFormulario) {
  return cuentaSchema.parse(datos);
}

// Editor de horario: un renglón por día de la semana.
export interface DiaHorarioFormulario {
  trabaja: boolean;
  horaInicio: string;
  horaFin: string;
  conAlmuerzo: boolean;
  almuerzoInicio: string;
  almuerzoFin: string;
}

const aMinutos = (hora: string) => {
  const [horas = 0, minutos = 0] = hora.split(':').map(Number);
  return horas * 60 + minutos;
};

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Devuelve el error de un día (o null) con las mismas reglas del servidor.
export function validarDia(dia: DiaHorarioFormulario): string | null {
  if (!dia.trabaja) return null;
  if (!HORA.test(dia.horaInicio) || !HORA.test(dia.horaFin)) return 'Indica la hora de entrada y de salida';
  if (aMinutos(dia.horaFin) <= aMinutos(dia.horaInicio)) return 'La salida debe ser posterior a la entrada';
  if (!dia.conAlmuerzo) return null;
  if (!HORA.test(dia.almuerzoInicio) || !HORA.test(dia.almuerzoFin)) return 'Indica el inicio y el fin del almuerzo';
  const inicio = aMinutos(dia.almuerzoInicio);
  const fin = aMinutos(dia.almuerzoFin);
  if (fin <= inicio || inicio < aMinutos(dia.horaInicio) || fin > aMinutos(dia.horaFin)) {
    return 'El almuerzo debe quedar dentro de la jornada';
  }
  return null;
}

export function aJornadas(dias: DiaHorarioFormulario[]): Jornada[] {
  return dias.flatMap((dia, indice) =>
    dia.trabaja
      ? [
          {
            diaSemana: indice + 1,
            horaInicio: dia.horaInicio,
            horaFin: dia.horaFin,
            almuerzoInicio: dia.conAlmuerzo ? dia.almuerzoInicio : null,
            almuerzoFin: dia.conAlmuerzo ? dia.almuerzoFin : null,
          },
        ]
      : [],
  );
}

export function desdeJornadas(jornadas: Jornada[]): DiaHorarioFormulario[] {
  return [1, 2, 3, 4, 5, 6, 7].map((diaSemana) => {
    const jornada = jornadas.find((item) => item.diaSemana === diaSemana);
    return jornada
      ? {
          trabaja: true,
          horaInicio: jornada.horaInicio,
          horaFin: jornada.horaFin,
          conAlmuerzo: jornada.almuerzoInicio !== null,
          almuerzoInicio: jornada.almuerzoInicio ?? '12:00',
          almuerzoFin: jornada.almuerzoFin ?? '13:00',
        }
      : { trabaja: false, horaInicio: '08:00', horaFin: '17:00', conAlmuerzo: true, almuerzoInicio: '12:00', almuerzoFin: '13:00' };
  });
}
