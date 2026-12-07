import { z } from 'zod';
import { errorObjetoEstricto } from './comunes.schema.js';
import { documentoSchema } from './propietarios.schema.js';

export const consultarFidelizacionSchema = z.strictObject({ documento: documentoSchema }, { error: errorObjetoEstricto });

export type ConsultarFidelizacionInput = z.infer<typeof consultarFidelizacionSchema>;
