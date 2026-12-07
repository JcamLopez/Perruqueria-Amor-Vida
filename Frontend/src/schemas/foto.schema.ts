import { z } from 'zod';
import { validarFoto } from '../utils/fotos';

// Validación de la foto privada antes de enviarla (tipo y tamaño). El Backend verifica además su contenido real.
export const archivoFotoSchema = z.instanceof(File, { error: 'Selecciona una foto' }).superRefine((archivo, contexto) => {
  const mensaje = validarFoto(archivo);
  if (mensaje) contexto.addIssue({ code: 'custom', message: mensaje });
});
