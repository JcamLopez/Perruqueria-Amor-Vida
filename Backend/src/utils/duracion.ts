const UNIDADES_EN_SEGUNDOS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 60 * 60 * 24,
};

// Convierte valores como "900s", "30m", "8h" o "7d" a segundos.
// El formato ya fue validado por env.ts (JWT_EXPIRES_IN).
export function duracionEnSegundos(valor: string): number {
  const coincidencia = /^(\d+)(s|m|h|d)$/.exec(valor);
  if (!coincidencia) {
    throw new Error(`Duración inválida: ${valor}`);
  }
  const cantidad = Number(coincidencia[1]);
  const unidad = coincidencia[2] ?? 's';
  return cantidad * (UNIDADES_EN_SEGUNDOS[unidad] ?? 1);
}
