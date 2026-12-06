import { z } from 'zod';
import { activoSchema, PRECIO_MAXIMO, tieneMaximoDosDecimales, visiblePublicoSchema } from './catalogo.schema.js';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  idQuerySchema,
  paginacionQuerySchema,
} from './comunes.schema.js';
import { diaOpcionalSchema } from './promociones.schema.js';

export const CANTIDAD_META_MAXIMA = 100_000;

const TIPOS_META = ['MONTO', 'CANTIDAD_COMPRAS'] as const;
const PERIODICIDADES = ['DIA', 'SEMANA', 'MES', 'ANIO', 'RANGO', 'HISTORICO'] as const;
const ALCANCES = ['TODO', 'SERVICIOS', 'PRODUCTOS'] as const;
const ESTADOS = ['activa', 'pausada', 'programada', 'finalizada'] as const;

function idSchema(mensaje: string) {
  return z.number({ error: mensaje }).int({ error: mensaje }).positive({ error: mensaje });
}

const camposCampana = {
  titulo: z
    .string({ error: 'El título es obligatorio' })
    .trim()
    .min(3, { error: 'El título debe tener al menos 3 caracteres' })
    .max(150, { error: 'El título no puede superar 150 caracteres' }),
  descripcion: z
    .string({ error: 'La descripción es obligatoria' })
    .trim()
    .min(10, { error: 'La descripción debe tener al menos 10 caracteres' })
    .max(1000, { error: 'La descripción no puede superar 1000 caracteres' }),
  tipoMeta: z.enum(TIPOS_META, { error: 'El tipo de meta debe ser MONTO o CANTIDAD_COMPRAS' }),
  valorMeta: z.number({ error: 'La meta debe ser un número' }).positive({ error: 'La meta debe ser mayor que cero' }),
  periodicidad: z.enum(PERIODICIDADES, { error: 'La periodicidad no es válida' }),
  fechaInicio: diaOpcionalSchema('La fecha de inicio'),
  fechaFin: diaOpcionalSchema('La fecha de fin'),
  alcance: z.enum(ALCANCES, { error: 'El alcance debe ser TODO, SERVICIOS o PRODUCTOS' }),
  recompensaDescripcion: z
    .string({ error: 'La recompensa es obligatoria' })
    .trim()
    .min(3, { error: 'La recompensa debe tener al menos 3 caracteres' })
    .max(255, { error: 'La recompensa no puede superar 255 caracteres' }),
  visiblePublico: visiblePublicoSchema,
  activo: activoSchema,
};

type DatosCampana = z.infer<z.ZodObject<typeof camposCampana>>;

function validarCombinacion(datos: DatosCampana, contexto: z.RefinementCtx): void {
  const fallo = (campo: string, mensaje: string) =>
    contexto.addIssue({ code: 'custom', path: [campo], message: mensaje });

  if (datos.tipoMeta === 'CANTIDAD_COMPRAS') {
    if (!Number.isInteger(datos.valorMeta)) fallo('valorMeta', 'La cantidad de compras debe ser un número entero');
    else if (datos.valorMeta > CANTIDAD_META_MAXIMA) fallo('valorMeta', `La cantidad máxima es ${CANTIDAD_META_MAXIMA}`);
  } else if (!tieneMaximoDosDecimales(datos.valorMeta)) {
    fallo('valorMeta', 'El monto admite máximo 2 decimales');
  } else if (datos.valorMeta > PRECIO_MAXIMO) {
    fallo('valorMeta', 'El monto supera el máximo permitido');
  }

  const inicio = datos.fechaInicio ?? null;
  const fin = datos.fechaFin ?? null;
  if (datos.periodicidad === 'RANGO') {
    if (inicio === null) fallo('fechaInicio', 'El rango de fechas necesita una fecha de inicio');
    if (fin === null) fallo('fechaFin', 'El rango de fechas necesita una fecha de fin');
  }
  if (datos.periodicidad === 'HISTORICO' && fin !== null) {
    fallo('fechaFin', 'Una campaña histórica no tiene fecha de fin');
  }
  // Las fechas AAAA-MM-DD se comparan como texto.
  if (inicio !== null && fin !== null && fin < inicio) {
    fallo('fechaFin', 'La fecha de fin no puede ser anterior a la fecha de inicio');
  }
}

export const crearCampanaSchema = z
  .strictObject(
    {
      ...camposCampana,
      alcance: camposCampana.alcance.default('TODO'),
      visiblePublico: visiblePublicoSchema.default(true),
      activo: activoSchema.default(true),
    },
    { error: errorObjetoEstricto },
  )
  .superRefine(validarCombinacion);

// PUT: reemplaza todos los datos editables (las fechas omitidas quedan vacías).
export const actualizarCampanaSchema = z
  .strictObject(camposCampana, { error: errorObjetoEstricto })
  .superRefine(validarCombinacion);

export const listarCampanasQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  estado: z.enum(ESTADOS, { error: 'El estado debe ser activa, pausada, programada o finalizada' }).optional(),
  tipoMeta: z.enum(TIPOS_META, { error: 'El tipo de meta no es válido' }).optional(),
  periodicidad: z.enum(PERIODICIDADES, { error: 'La periodicidad no es válida' }).optional(),
  alcance: z.enum(ALCANCES, { error: 'El alcance no es válido' }).optional(),
  visiblePublico: booleanoQuerySchema('El filtro visiblePublico').optional(),
});

export const propietarioIdParamSchema = z.object({
  propietarioId: z
    .string({ error: 'El propietario es obligatorio' })
    .regex(/^\d+$/, { error: 'El propietario debe ser numérico' }),
});

export const progresoQuerySchema = z.object({
  pendientes: booleanoQuerySchema('El filtro pendientes').optional(),
});

export const buscarPropietariosFidelizacionQuerySchema = z.object({
  busqueda: busquedaQuerySchema,
  propietarioId: idQuerySchema('El propietario').optional(),
});

export const redimirSchema = z.strictObject(
  { campanaId: idSchema('Selecciona la campaña'), propietarioId: idSchema('Selecciona el propietario') },
  { error: errorObjetoEstricto },
);

function diaQuerySchema(etiqueta: string) {
  return z.iso.date({ error: `${etiqueta} debe tener formato AAAA-MM-DD` }).optional();
}

export const listarRedencionesQuerySchema = paginacionQuerySchema
  .extend({
    campanaId: idQuerySchema('La campaña').optional(),
    propietarioId: idQuerySchema('El propietario').optional(),
    desde: diaQuerySchema('La fecha inicial'),
    hasta: diaQuerySchema('La fecha final'),
  })
  .refine((consulta) => !consulta.desde || !consulta.hasta || consulta.desde <= consulta.hasta, {
    path: ['hasta'],
    error: 'La fecha final no puede ser anterior a la inicial',
  });

export type CrearCampanaInput = z.infer<typeof crearCampanaSchema>;
export type ActualizarCampanaInput = z.infer<typeof actualizarCampanaSchema>;
export type ListarCampanasQuery = z.infer<typeof listarCampanasQuerySchema>;
export type ProgresoQuery = z.infer<typeof progresoQuerySchema>;
export type BuscarPropietariosFidelizacionQuery = z.infer<typeof buscarPropietariosFidelizacionQuerySchema>;
export type RedimirInput = z.infer<typeof redimirSchema>;
export type ListarRedencionesQuery = z.infer<typeof listarRedencionesQuerySchema>;
