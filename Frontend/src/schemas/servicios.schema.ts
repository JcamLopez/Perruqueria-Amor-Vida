import { z } from 'zod';
import { validarImagenCatalogo } from '../utils/archivos';

// Límite de Decimal(12, 2) en el Backend.
const PRECIO_MAXIMO = 9_999_999_999.99;

// Mismas reglas que Backend/src/schemas/servicios.schema.ts. El precio se escribe en pesos,
// sin puntos de miles; admite hasta 2 decimales con coma o punto ("35000" o "35000,50").
export const servicioSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el nombre del servicio' })
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(100, { error: 'El nombre no puede superar 100 caracteres' }),
  descripcion: z
    .string()
    .trim()
    .max(1000, { error: 'La descripción no puede superar 1000 caracteres' })
    .transform((valor) => (valor === '' ? null : valor)),
  precio: z
    .string()
    .trim()
    .min(1, { error: 'Escribe el precio' })
    .regex(/^\d+([.,]\d{1,2})?$/, { error: 'Escribe el precio solo con números, sin puntos de miles' })
    .transform((valor) => Number(valor.replace(',', '.')))
    .pipe(
      z
        .number()
        .positive({ error: 'El precio debe ser mayor que cero' })
        .max(PRECIO_MAXIMO, { error: 'El precio supera el máximo permitido' }),
    ),
  activo: z.boolean(),
  visiblePublico: z.boolean(),
});

export type ServicioFormularioEntrada = z.input<typeof servicioSchema>;
export type ServicioFormularioSalida = z.output<typeof servicioSchema>;

// Validación previa de la imagen (tipo y tamaño). El Backend verifica además su contenido real.
export const imagenServicioSchema = z.instanceof(File, { error: 'Selecciona una imagen' }).superRefine((archivo, contexto) => {
  const mensaje = validarImagenCatalogo(archivo);
  if (mensaje) contexto.addIssue({ code: 'custom', message: mensaje });
});
