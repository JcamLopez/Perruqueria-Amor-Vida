import { z } from 'zod';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  idQuerySchema,
  paginacionQuerySchema,
} from './comunes.schema.js';

const EDAD_MAXIMA_ANIOS = 40;

export const especieSchema = z.enum(['PERRO', 'GATO'], { error: 'La especie debe ser PERRO o GATO' });

export const temperamentoSchema = z.enum(['DOCIL', 'NERVIOSO', 'BRAVO'], {
  error: 'El temperamento debe ser DOCIL, NERVIOSO o BRAVO',
});

// Convierte "AAAA-MM-DD" en una fecha UTC a medianoche si el día existe en el calendario.
function parsearFechaCalendario(valor: string): Date | null {
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    return null;
  }
  return fecha;
}

const fechaNacimientoSchema = z
  .string({ error: 'La fecha de nacimiento debe tener el formato AAAA-MM-DD' })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'La fecha de nacimiento debe tener el formato AAAA-MM-DD' })
  .transform((valor, contexto) => {
    const fecha = parsearFechaCalendario(valor);
    if (!fecha) {
      contexto.addIssue({ code: 'custom', message: 'La fecha de nacimiento no es una fecha válida' });
      return z.NEVER;
    }
    const hoy = new Date();
    if (fecha.getTime() > hoy.getTime()) {
      contexto.addIssue({ code: 'custom', message: 'La fecha de nacimiento no puede ser futura' });
      return z.NEVER;
    }
    const limite = new Date(hoy);
    limite.setUTCFullYear(limite.getUTCFullYear() - EDAD_MAXIMA_ANIOS);
    if (fecha.getTime() < limite.getTime()) {
      contexto.addIssue({
        code: 'custom',
        message: `La fecha de nacimiento no puede ser de hace más de ${EDAD_MAXIMA_ANIOS} años`,
      });
      return z.NEVER;
    }
    return fecha;
  })
  .nullable()
  .optional();

// Texto opcional: una cadena vacía se guarda como null.
function textoOpcionalSchema(etiqueta: string, maximo: number) {
  return z
    .string({ error: `${etiqueta} debe ser texto` })
    .trim()
    .max(maximo, { error: `${etiqueta} no puede superar ${maximo} caracteres` })
    .transform((valor) => (valor === '' ? null : valor))
    .nullable()
    .optional();
}

const camposMascota = {
  nombre: z
    .string({ error: 'El nombre de la mascota es obligatorio' })
    .trim()
    .min(1, { error: 'El nombre de la mascota es obligatorio' })
    .max(80, { error: 'El nombre no puede superar 80 caracteres' }),
  propietarioId: z
    .number({ error: 'Debes seleccionar un propietario' })
    .int({ error: 'Propietario inválido' })
    .positive({ error: 'Propietario inválido' }),
  especie: especieSchema,
  raza: textoOpcionalSchema('La raza', 80),
  fechaNacimiento: fechaNacimientoSchema,
  edadManual: textoOpcionalSchema('La edad', 50),
  temperamento: temperamentoSchema.optional(),
  descripcion: textoOpcionalSchema('La descripción', 2000),
};

// La edad se registra por fecha de nacimiento o de forma manual, nunca ambas a la vez.
function sinEdadDuplicada(datos: { fechaNacimiento?: Date | null; edadManual?: string | null }): boolean {
  return !(datos.fechaNacimiento && datos.edadManual);
}

const mensajeEdadDuplicada = {
  error: 'Indica la fecha de nacimiento o la edad manual, no ambas',
  path: ['edadManual'],
};

export const crearMascotaSchema = z
  .strictObject(camposMascota, { error: errorObjetoEstricto })
  .refine(sinEdadDuplicada, mensajeEdadDuplicada);

export const actualizarMascotaSchema = z
  .strictObject(camposMascota, { error: errorObjetoEstricto })
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar',
  })
  .refine(sinEdadDuplicada, mensajeEdadDuplicada);

export const listarMascotasQuerySchema = paginacionQuerySchema.extend({
  q: busquedaQuerySchema,
  propietarioId: idQuerySchema('El propietario').optional(),
  especie: especieSchema.optional(),
  esBravo: booleanoQuerySchema('El filtro esBravo').optional(),
  activo: booleanoQuerySchema('El filtro activo').optional(),
});

export const descargarConsentimientoQuerySchema = z.object({
  descargar: booleanoQuerySchema('El parámetro descargar').optional(),
});

export type CrearMascotaInput = z.infer<typeof crearMascotaSchema>;
export type ActualizarMascotaInput = z.infer<typeof actualizarMascotaSchema>;
export type ListarMascotasQuery = z.infer<typeof listarMascotasQuerySchema>;
export type DescargarConsentimientoQuery = z.infer<typeof descargarConsentimientoQuerySchema>;
