export interface Edad {
  anios: number;
  meses: number;
}

// Edad cumplida (años y meses) a partir de una fecha de nacimiento guardada como fecha UTC.
export function calcularEdad(fechaNacimiento: Date, referencia: Date = new Date()): Edad {
  let meses =
    (referencia.getUTCFullYear() - fechaNacimiento.getUTCFullYear()) * 12 +
    (referencia.getUTCMonth() - fechaNacimiento.getUTCMonth());
  if (referencia.getUTCDate() < fechaNacimiento.getUTCDate()) {
    meses -= 1;
  }
  const totalMeses = Math.max(meses, 0);
  return { anios: Math.floor(totalMeses / 12), meses: totalMeses % 12 };
}

// Fecha de calendario en formato AAAA-MM-DD.
export function formatearFechaCalendario(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}
