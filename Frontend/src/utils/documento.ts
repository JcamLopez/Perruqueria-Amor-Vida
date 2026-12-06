import type { ClipboardEvent } from 'react';

export const LONGITUD_MAXIMA_DOCUMENTO = 10;
export const LONGITUD_TELEFONO = 10;

// Misma regla que el Backend: sin espacios ni puntos ("1.234 567" → "1234567").
export function normalizarDocumento(valor: string): string {
  return valor.replace(/[\s.]+/g, '');
}

// Misma regla que el Backend: sin espacios ni guiones ("300-123 4567" → "3001234567").
export function normalizarTelefono(valor: string): string {
  return valor.replace(/[\s-]+/g, '');
}

// Deja solo dígitos mientras se escribe, para que maxLength cuente dígitos reales.
export function soloDigitos(valor: string, maximo: number): string {
  return valor.replace(/\D/g, '').slice(0, maximo);
}

// Teléfonos pegados con indicativo de Colombia ("+57 300 123 4567") conservan los 10 dígitos locales.
export function soloDigitosTelefono(valor: string): string {
  const digitos = valor.replace(/\D/g, '');
  const local = digitos.length > LONGITUD_TELEFONO && digitos.startsWith('57') ? digitos.slice(2) : digitos;
  return local.slice(0, LONGITUD_TELEFONO);
}

// Al pegar, el navegador recorta al maxLength antes de quitar los separadores ("1.020.304.050" → "1.020.304.").
// Por eso se intercepta el pegado y se insertan solo los dígitos en la posición del cursor.
export function pegarSoloDigitos(
  evento: ClipboardEvent<HTMLInputElement>,
  limpiar: (valor: string) => string,
  aplicar: (valor: string) => void,
): void {
  evento.preventDefault();
  const campo = evento.currentTarget;
  const pegado = evento.clipboardData.getData('text');
  const inicio = campo.selectionStart ?? campo.value.length;
  const fin = campo.selectionEnd ?? campo.value.length;
  const combinado = campo.value.slice(0, inicio) + pegado + campo.value.slice(fin);
  // Si se reemplaza todo el contenido, el texto pegado se limpia solo (respeta el indicativo +57).
  aplicar(inicio === 0 && fin === campo.value.length ? limpiar(pegado) : limpiar(combinado));
}

// Solo para mostrar: "3001234567" → "300 123 4567". Valores con otro formato se muestran tal cual.
export function formatearTelefono(telefono: string): string {
  return /^\d{10}$/.test(telefono) ? `${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}` : telefono;
}
