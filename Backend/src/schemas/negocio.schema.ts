import { z } from 'zod';
import { esEnlaceDeRed, type RedSocial } from '../utils/enlaces.js';
import { normalizarWhatsapp } from '../utils/negocio.js';
import { errorObjetoEstricto } from './comunes.schema.js';

// Texto opcional: vacío o ausente se guarda como null.
function textoOpcional(etiqueta: string, maximo: number) {
  return z
    .string({ error: `${etiqueta} debe ser un texto` })
    .trim()
    .max(maximo, { error: `${etiqueta} no puede superar ${maximo} caracteres` })
    .nullish()
    .transform((valor) => valor || null);
}

const NOMBRES_RED: Readonly<Record<RedSocial, string>> = {
  instagram: 'Instagram (instagram.com)',
  facebook: 'Facebook (facebook.com)',
  tiktok: 'TikTok (tiktok.com)',
};

// Enlace opcional a una red social: https y del dominio de esa red.
function enlaceRed(red: RedSocial) {
  return textoOpcional('El enlace', 255).refine((valor) => valor === null || esEnlaceDeRed(valor, red), {
    error: `Debe ser un enlace https de ${NOMBRES_RED[red]}`,
  });
}

// Hora opcional "HH:mm"; vacío o ausente se guarda como null.
const horaOpcional = textoOpcional('La hora', 5).refine((valor) => valor === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(valor), {
  error: 'La hora debe tener formato HH:mm',
});

export const actualizarNegocioSchema = z.strictObject(
  {
    nombreComercial: z
      .string({ error: 'El nombre comercial es obligatorio' })
      .trim()
      .min(3, { error: 'El nombre comercial debe tener al menos 3 caracteres' })
      .max(120, { error: 'El nombre comercial no puede superar 120 caracteres' }),
    descripcionSeo: textoOpcional('La descripción', 500),
    direccion: textoOpcional('La dirección', 200),
    ciudad: textoOpcional('La ciudad', 100),
    barrio: textoOpcional('El barrio', 100),
    telefono: textoOpcional('El teléfono', 30).refine((valor) => valor === null || /^\+?[\d\s()-]{7,}$/.test(valor), {
      error: 'El teléfono solo admite números, espacios, paréntesis y guiones (mínimo 7)',
    }),
    whatsapp: textoOpcional('El WhatsApp', 30)
      .refine((valor) => valor === null || normalizarWhatsapp(valor) !== null, {
        error: 'Escribe un celular de 10 dígitos o un número con indicativo de país',
      })
      .transform((valor) => (valor === null ? null : normalizarWhatsapp(valor))),
    horarios: textoOpcional('Los horarios', 255),
    // Solo enlaces https: evita "javascript:" y similares en la página pública.
    urlGoogleMaps: textoOpcional('El enlace de Google Maps', 255).refine(
      (valor) => valor === null || z.url({ protocol: /^https$/ }).safeParse(valor).success,
      { error: 'El enlace debe ser una dirección que empiece por https://' },
    ),
    instagramUrl: enlaceRed('instagram'),
    facebookUrl: enlaceRed('facebook'),
    tiktokUrl: enlaceRed('tiktok'),
    horaLimiteReservaHoy: horaOpcional,
    horaLimiteEntregaMascota: horaOpcional,
  },
  { error: errorObjetoEstricto },
);

export type ActualizarNegocioInput = z.infer<typeof actualizarNegocioSchema>;
