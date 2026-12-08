import { z } from 'zod';
import type { NegocioPayload } from '../types/negocio.types';
import { esEnlaceDeRed, type RedSocial } from '../utils/enlaces';
import { normalizarWhatsapp } from '../utils/whatsapp';

// Mismas reglas que Backend/src/schemas/negocio.schema.ts.
const texto = (etiqueta: string, maximo: number) =>
  z.string().trim().max(maximo, { error: `${etiqueta} no puede superar ${maximo} caracteres` });

const NOMBRES_RED: Readonly<Record<RedSocial, string>> = {
  instagram: 'Instagram (instagram.com)',
  facebook: 'Facebook (facebook.com)',
  tiktok: 'TikTok (tiktok.com)',
};

const enlaceRed = (red: RedSocial) =>
  texto('El enlace', 255).refine((v) => v === '' || esEnlaceDeRed(v, red), {
    error: `Debe ser un enlace https de ${NOMBRES_RED[red]}`,
  });

export const negocioSchema = z
  .object({
    nombreComercial: z
      .string()
      .trim()
      .min(1, { error: 'Escribe el nombre comercial' })
      .min(3, { error: 'El nombre comercial debe tener al menos 3 caracteres' })
      .max(120, { error: 'El nombre comercial no puede superar 120 caracteres' }),
    descripcionSeo: texto('La descripción', 500),
    direccion: texto('La dirección', 200),
    ciudad: texto('La ciudad', 100),
    barrio: texto('El barrio', 100),
    telefono: texto('El teléfono', 30).refine((v) => v === '' || /^\+?[\d\s()-]{7,}$/.test(v), {
      error: 'Solo números, espacios, paréntesis y guiones (mínimo 7)',
    }),
    whatsapp: texto('El WhatsApp', 30).refine((v) => v === '' || normalizarWhatsapp(v) !== null, {
      error: 'Escribe un celular de 10 dígitos o un número con indicativo de país',
    }),
    horarios: texto('Los horarios', 255),
    urlGoogleMaps: texto('El enlace', 255).refine((v) => v === '' || /^https:\/\/\S+\.\S+$/.test(v), {
      error: 'El enlace debe empezar por https://',
    }),
    instagramUrl: enlaceRed('instagram'),
    facebookUrl: enlaceRed('facebook'),
    tiktokUrl: enlaceRed('tiktok'),
    // El campo de hora del navegador entrega "HH:mm" o vacío.
    horaLimiteReservaHoy: z.string(),
    horaLimiteEntregaMascota: z.string(),
  })
  .transform(
    (datos): NegocioPayload => ({
      nombreComercial: datos.nombreComercial,
      descripcionSeo: datos.descripcionSeo || null,
      direccion: datos.direccion || null,
      ciudad: datos.ciudad || null,
      barrio: datos.barrio || null,
      telefono: datos.telefono || null,
      whatsapp: datos.whatsapp || null,
      horarios: datos.horarios || null,
      urlGoogleMaps: datos.urlGoogleMaps || null,
      instagramUrl: datos.instagramUrl || null,
      facebookUrl: datos.facebookUrl || null,
      tiktokUrl: datos.tiktokUrl || null,
      horaLimiteReservaHoy: datos.horaLimiteReservaHoy || null,
      horaLimiteEntregaMascota: datos.horaLimiteEntregaMascota || null,
    }),
  );

export type NegocioFormularioEntrada = z.input<typeof negocioSchema>;
export type NegocioFormularioSalida = z.output<typeof negocioSchema>;
