import { z } from 'zod';
import {
  activoSchema,
  descripcionCatalogoSchema,
  PRECIO_MAXIMO,
  tieneMaximoDosDecimales,
  visiblePublicoSchema,
} from './catalogo.schema.js';
import {
  booleanoQuerySchema,
  busquedaQuerySchema,
  errorObjetoEstricto,
  paginacionQuerySchema,
} from './comunes.schema.js';

const TIPOS_DESCUENTO = ['PORCENTAJE', 'PRECIO_FIJO', 'DOS_POR_UNO'] as const;
const ALCANCES = ['SERVICIO', 'PAQUETE', 'PRODUCTO', 'GENERAL'] as const;

export function esDiaDeCalendario(valor: string): boolean {
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

export function diaOpcionalSchema(etiqueta: string) {
  const mensaje = `${etiqueta} debe ser una fecha válida con formato AAAA-MM-DD`;
  return z
    .string({ error: mensaje })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: mensaje, abort: true })
    .refine(esDiaDeCalendario, { error: mensaje })
    .nullable()
    .optional();
}

const camposPromocion = {
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(120, { error: 'El nombre no puede superar 120 caracteres' }),
  descripcion: descripcionCatalogoSchema,
  tipoDescuento: z.enum(TIPOS_DESCUENTO, { error: 'El tipo debe ser PORCENTAJE, PRECIO_FIJO o DOS_POR_UNO' }),
  valor: z.number({ error: 'El valor debe ser un número' }).nullable().optional(),
  aplicaA: z.enum(ALCANCES, { error: 'El alcance debe ser SERVICIO, PAQUETE, PRODUCTO o GENERAL' }),
  referenciaId: z
    .number({ error: 'El ítem debe identificarse con un número' })
    .int({ error: 'El ítem debe identificarse con un número entero' })
    .positive({ error: 'El identificador del ítem debe ser mayor que cero' })
    .nullable()
    .optional(),
  fechaInicio: diaOpcionalSchema('La fecha de inicio'),
  fechaFin: diaOpcionalSchema('La fecha de fin'),
  activo: activoSchema,
  visiblePublico: visiblePublicoSchema,
};

type DatosPromocion = z.infer<z.ZodObject<typeof camposPromocion>>;

// Reglas que dependen de la combinación de tipo, alcance y fechas.
function validarCombinacion(datos: DatosPromocion, contexto: z.RefinementCtx): void {
  const fallo = (campo: string, mensaje: string) =>
    contexto.addIssue({ code: 'custom', path: [campo], message: mensaje });
  const valor = datos.valor ?? null;

  if (datos.tipoDescuento === 'DOS_POR_UNO') {
    if (valor !== null && valor !== 0) fallo('valor', 'La promoción 2x1 no lleva valor');
  } else if (valor === null) {
    fallo('valor', 'El valor es obligatorio para este tipo de promoción');
  } else if (valor <= 0) {
    fallo('valor', 'El valor debe ser mayor que cero');
  } else if (!tieneMaximoDosDecimales(valor)) {
    fallo('valor', 'El valor admite máximo 2 decimales');
  } else if (datos.tipoDescuento === 'PORCENTAJE' && valor > 100) {
    fallo('valor', 'El porcentaje no puede ser mayor que 100');
  } else if (valor > PRECIO_MAXIMO) {
    fallo('valor', 'El precio supera el máximo permitido');
  }

  const referencia = datos.referenciaId ?? null;
  if (datos.aplicaA === 'GENERAL') {
    if (datos.tipoDescuento !== 'PORCENTAJE') {
      fallo('aplicaA', 'Solo las promociones de porcentaje pueden aplicar a todo el negocio');
    }
    if (referencia !== null) fallo('referenciaId', 'Una promoción general no lleva un ítem específico');
  } else if (referencia === null) {
    fallo('referenciaId', 'Selecciona el ítem al que aplica la promoción');
  }

  // Las fechas AAAA-MM-DD se comparan como texto.
  if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
    fallo('fechaFin', 'La fecha de fin no puede ser anterior a la fecha de inicio');
  }
}

export const crearPromocionSchema = z
  .strictObject(
    {
      ...camposPromocion,
      activo: activoSchema.default(true),
      visiblePublico: visiblePublicoSchema.default(true),
    },
    { error: errorObjetoEstricto },
  )
  .superRefine(validarCombinacion);

// PUT: reemplaza todos los datos editables (las fechas y la descripción omitidas quedan vacías).
export const actualizarPromocionSchema = z
  .strictObject(camposPromocion, { error: errorObjetoEstricto })
  .superRefine(validarCombinacion);

export const listarPromocionesQuerySchema = paginacionQuerySchema.extend({
  busqueda: busquedaQuerySchema,
  activo: booleanoQuerySchema('El filtro activo').optional(),
  visiblePublico: booleanoQuerySchema('El filtro visiblePublico').optional(),
  tipo: z.enum(TIPOS_DESCUENTO, { error: 'El tipo de promoción no es válido' }).optional(),
  vigencia: z
    .enum(['vigentes', 'programadas', 'vencidas'], { error: 'La vigencia debe ser vigentes, programadas o vencidas' })
    .optional(),
  orden: z
    .enum(['nombre', 'fechaInicio', 'fechaFin'], { error: 'El orden debe ser nombre, fechaInicio o fechaFin' })
    .default('nombre'),
  direccion: z.enum(['asc', 'desc'], { error: 'La dirección debe ser asc o desc' }).default('asc'),
});

export type CrearPromocionInput = z.infer<typeof crearPromocionSchema>;
export type ActualizarPromocionInput = z.infer<typeof actualizarPromocionSchema>;
export type ListarPromocionesQuery = z.infer<typeof listarPromocionesQuerySchema>;
