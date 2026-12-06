const formatoCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// Formatea un valor en pesos colombianos: 35000 → "$ 35.000".
export function formatearCOP(valor: number): string {
  return formatoCOP.format(valor);
}

// Interpreta el texto de un campo de precio; null si todavía no es un precio válido.
export function leerPrecio(valor: string): number | null {
  const limpio = valor.trim();
  if (!/^\d+([.,]\d{1,2})?$/.test(limpio)) return null;
  const numero = Number(limpio.replace(',', '.'));
  return numero > 0 ? numero : null;
}

// Texto de ayuda bajo un campo de precio: muestra el valor en COP mientras se escribe.
export function ayudaPrecio(valor: string): string {
  const numero = leerPrecio(valor);
  return numero === null ? 'En pesos colombianos, sin puntos de miles.' : `Se mostrará como ${formatearCOP(numero)}.`;
}
