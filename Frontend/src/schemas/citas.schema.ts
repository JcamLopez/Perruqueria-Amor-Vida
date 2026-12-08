import { z } from 'zod';
import type { SolicitudCitaPayload } from '../types/citas.types';
import { diaNegocio } from '../utils/citas';

// Mismas reglas que Backend/src/schemas/citas.schema.ts (el servidor vuelve a validar todo).
export const solicitudCitaSchema = z
  .object({
    modo: z.enum(['SERVICIOS', 'PAQUETE']),
    servicioIds: z.array(z.number()),
    paqueteId: z.string(),
    fechaSolicitada: z
      .string()
      .min(1, { error: 'Elige la fecha' })
      .refine((dia) => dia >= diaNegocio(), { error: 'Elige hoy o una fecha posterior' }),
    // '' = cualquier profesional disponible.
    trabajadorId: z.string(),
    nombreMascota: z
      .string()
      .trim()
      .min(2, { error: 'Escribe el nombre de tu mascota' })
      .max(60, { error: 'Máximo 60 caracteres' }),
    especie: z.enum(['PERRO', 'GATO']),
    tamano: z.enum(['PEQUENO', 'MEDIANO', 'GRANDE']),
    nombreCliente: z.string().trim().min(3, { error: 'Escribe tu nombre' }).max(120, { error: 'Máximo 120 caracteres' }),
    telefono: z
      .string()
      .transform((valor) => valor.replace(/[\s-]+/g, ''))
      .pipe(z.string().regex(/^\d{10}$/, { error: 'Escribe tu WhatsApp de 10 dígitos' })),
    documentoCliente: z
      .string()
      .transform((valor) => valor.replace(/[\s.]+/g, ''))
      .pipe(z.string().regex(/^(\d{6,10})?$/, { error: 'El documento debe tener entre 6 y 10 dígitos' })),
    observaciones: z.string().trim().max(500, { error: 'Máximo 500 caracteres' }),
    sitioWeb: z.string(),
  })
  .superRefine((datos, contexto) => {
    if (datos.modo === 'SERVICIOS' && datos.servicioIds.length === 0) {
      contexto.addIssue({ code: 'custom', path: ['servicioIds'], message: 'Elige al menos un servicio' });
    }
    if (datos.modo === 'PAQUETE' && !datos.paqueteId) {
      contexto.addIssue({ code: 'custom', path: ['paqueteId'], message: 'Elige un paquete' });
    }
  })
  .transform(
    ({
      modo,
      servicioIds,
      paqueteId,
      documentoCliente,
      observaciones,
      sitioWeb,
      trabajadorId,
      ...datos
    }): SolicitudCitaPayload => ({
      ...datos,
      trabajadorId: trabajadorId ? Number(trabajadorId) : null,
      servicioIds: modo === 'SERVICIOS' ? servicioIds : [],
      paqueteId: modo === 'PAQUETE' ? Number(paqueteId) : null,
      documentoCliente: documentoCliente || null,
      observaciones: observaciones || null,
      ...(sitioWeb ? { sitioWeb } : {}),
    }),
  );

export type SolicitudCitaEntrada = z.input<typeof solicitudCitaSchema>;
export type SolicitudCitaSalida = z.output<typeof solicitudCitaSchema>;
