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
}

export type NegocioPayload = Negocio;
