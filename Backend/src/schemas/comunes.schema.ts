import { z } from 'zod';

export const idParamSchema = z.object({
  id: z
    .string({ error: 'El identificador es obligatorio' })
    .regex(/^\d+$/, { error: 'El identificador debe ser numérico' }),
});

export const cambiarEstadoSchema = z.object({
  activo: z.boolean({ error: 'El campo activo debe ser verdadero o falso' }),
});

export type CambiarEstadoInput = z.infer<typeof cambiarEstadoSchema>;

// Mensaje en español para objetos estrictos (campos no permitidos o cuerpo que no es objeto).
export const errorObjetoEstricto: z.core.$ZodErrorMap = (issue) =>
  issue.code === 'unrecognized_keys'
    ? `Campo no permitido: ${issue.keys.join(', ')}`
    : 'Los datos enviados deben ser un objeto';

// Booleano recibido como texto en la query string ("true" / "false").
export function booleanoQuerySchema(nombreCampo: string) {
  return z
    .enum(['true', 'false'], { error: `${nombreCampo} debe ser true o false` })
    .transform((valor) => valor === 'true');
}

// Identificador positivo recibido como texto en la query string.
export function idQuerySchema(nombreCampo: string) {
  return z
    .string({ error: `${nombreCampo} debe ser numérico` })
    .regex(/^\d+$/, { error: `${nombreCampo} debe ser numérico` })
    .transform(Number)
    .refine((valor) => valor > 0, { error: `${nombreCampo} debe ser mayor que cero` });
}

export const POR_PAGINA_MAXIMO = 100;

export const paginacionQuerySchema = z.object({
  pagina: z
    .string()
    .regex(/^\d+$/, { error: 'La página debe ser un número entero' })
    .transform(Number)
    .refine((valor) => valor >= 1, { error: 'La página debe ser mayor o igual a 1' })
    .default(1),
  porPagina: z
    .string()
    .regex(/^\d+$/, { error: 'El tamaño de página debe ser un número entero' })
    .transform(Number)
    .refine((valor) => valor >= 1 && valor <= POR_PAGINA_MAXIMO, {
      error: `El tamaño de página debe estar entre 1 y ${POR_PAGINA_MAXIMO}`,
    })
    .default(20),
});

// Texto de búsqueda opcional; una cadena vacía equivale a no filtrar.
export const busquedaQuerySchema = z
  .string({ error: 'La búsqueda debe ser texto' })
  .trim()
  .max(120, { error: 'La búsqueda no puede superar 120 caracteres' })
  .transform((valor) => (valor === '' ? undefined : valor))
  .optional();
