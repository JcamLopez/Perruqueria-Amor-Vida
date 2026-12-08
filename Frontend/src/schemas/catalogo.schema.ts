import { z } from 'zod';
import { validarImagenCatalogo } from '../utils/archivos';

// Reglas comunes de servicios y paquetes, iguales a Backend/src/schemas/catalogo.schema.ts.

// Límite de Decimal(12, 2) en el Backend.
const PRECIO_MAXIMO = 9_999_999_999.99;

export const nombreCatalogoSchema = (elemento: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Escribe el nombre del ${elemento}` })
    .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
    .max(100, { error: 'El nombre no puede superar 100 caracteres' });

export const descripcionCatalogoSchema = z
  .string()
  .trim()
  .max(1000, { error: 'La descripción no puede superar 1000 caracteres' })
  .transform((valor) => (valor === '' ? null : valor));

// El precio se escribe en pesos, sin puntos de miles; admite hasta 2 decimales ("35000" o "35000,50").
export const precioCatalogoSchema = z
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
  );

// Validación previa de la imagen (tipo y tamaño). El Backend verifica además su contenido real.
export const imagenCatalogoSchema = z.instanceof(File, { error: 'Selecciona una imagen' }).superRefine((archivo, contexto) => {
  const mensaje = validarImagenCatalogo(archivo);
  if (mensaje) contexto.addIssue({ code: 'custom', message: mensaje });
});

// Minutos de agenda: de 15 a 480, en pasos de 5 (mismas reglas que el Backend).
export const duracionMinutosSchema = z
  .string()
  .trim()
  .min(1, { error: 'Escribe la duración en minutos' })
  .regex(/^\d+$/, { error: 'Escribe solo números' })
  .transform(Number)
  .pipe(
    z
      .number()
      .min(15, { error: 'La duración mínima es de 15 minutos' })
      .max(480, { error: 'La duración máxima es de 480 minutos (8 horas)' })
      .multipleOf(5, { error: 'Usa pasos de 5 minutos' }),
  );
