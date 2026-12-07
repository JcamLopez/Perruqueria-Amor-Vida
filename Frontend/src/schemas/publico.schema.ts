import { z } from 'zod';

export const consultaDocumentoSchema = z.object({
  documento: z
    .string()
    .transform((valor) => valor.replace(/[\s.]+/g, ''))
    .pipe(
      z
        .string()
        .min(1, { error: 'Escribe tu número de documento' })
        .regex(/^\d{6,10}$/, { error: 'El documento debe tener entre 6 y 10 dígitos, solo números' }),
    ),
});

export type ConsultaDocumentoEntrada = z.input<typeof consultaDocumentoSchema>;
export type ConsultaDocumentoSalida = z.output<typeof consultaDocumentoSchema>;
