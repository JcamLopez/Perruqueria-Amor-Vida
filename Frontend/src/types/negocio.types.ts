export interface Negocio {
  nombreComercial: string;
  descripcionSeo: string | null;
  direccion: string | null;
  ciudad: string | null;
  barrio: string | null;
  telefono: string | null;
  // Formato internacional sin signos (p. ej. 573001234567).
  whatsapp: string | null;
  horarios: string | null;
  urlGoogleMaps: string | null;
  // Redes sociales (https del dominio de cada red).
  instagramUrl: string | null;
  facebookUrl: string | null;
  tiktokUrl: string | null;
  // "HH:mm" de Colombia o null.
  horaLimiteReservaHoy: string | null;
  horaLimiteEntregaMascota: string | null;
}

export type NegocioPayload = Negocio;
