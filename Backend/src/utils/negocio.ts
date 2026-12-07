// Convierte un número de WhatsApp escrito libremente al formato internacional que usa wa.me.
// Un celular colombiano de 10 dígitos (empieza por 3) recibe el indicativo 57. Devuelve null si no es válido.
export function normalizarWhatsapp(valor: string): string | null {
  const limpio = valor.trim();
  if (!/^\+?[\d\s()-]+$/.test(limpio)) return null;
  const digitos = limpio.replace(/\D/g, '');
  if (digitos.length === 10 && digitos.startsWith('3')) return `57${digitos}`;
  return digitos.length >= 11 && digitos.length <= 15 ? digitos : null;
}
