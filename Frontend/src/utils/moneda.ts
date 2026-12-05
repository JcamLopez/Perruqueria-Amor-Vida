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
