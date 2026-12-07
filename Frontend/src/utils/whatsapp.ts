// Misma regla que Backend/src/utils/negocio.ts: celular colombiano → indicativo 57.
export function normalizarWhatsapp(valor: string): string | null {
  const limpio = valor.trim();
  if (!/^\+?[\d\s()-]+$/.test(limpio)) return null;
  const digitos = limpio.replace(/\D/g, '');
  if (digitos.length === 10 && digitos.startsWith('3')) return `57${digitos}`;
  return digitos.length >= 11 && digitos.length <= 15 ? digitos : null;
}

export function enlaceWhatsapp(numero: string, mensaje?: string): string {
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : '';
  return `https://wa.me/${numero}${texto}`;
}

export const MENSAJE_WHATSAPP = 'Hola, quiero información sobre los servicios para mi mascota.';
