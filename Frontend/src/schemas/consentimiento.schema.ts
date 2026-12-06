import { z } from 'zod';
import { validarArchivoConsentimiento } from '../utils/archivos';

// Validación previa del archivo de consentimiento (tipo y tamaño). El Backend verifica además su contenido real.
export const archivoConsentimientoSchema = z.instanceof(File, { error: 'Selecciona un archivo' }).superRefine((archivo, contexto) => {
  const mensaje = validarArchivoConsentimiento(archivo);
  if (mensaje) contexto.addIssue({ code: 'custom', message: mensaje });
});
