// Firma del desarrollador en el pie de la página pública. No se edita desde el panel.

const CELULAR_INTERNACIONAL = '573222189406';
const MENSAJE = 'Hola, Ing. Juan Camilo. Vi su trabajo en la página de Perruquería Amor y Vida y quiero consultar por un proyecto web.';

export const CREDITOS = {
  nombre: 'Ing. Juan Camilo López Marín',
  celular: '322 218 9406',
  whatsapp: `https://wa.me/${CELULAR_INTERNACIONAL}?text=${encodeURIComponent(MENSAJE)}`,
  telefono: `tel:+${CELULAR_INTERNACIONAL}`,
  // Enlace al portafolio o sitio web. Déjalo vacío para ocultarlo; al pegar aquí una URL
  // (p. ej. 'https://mi-portafolio.com') se mostrará automáticamente un enlace discreto "Ver portafolio".
  enlace: '',
} as const;
