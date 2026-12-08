// "HH:mm" → minutos desde la medianoche.
export function aMinutos(hora: string): number {
  const [horas = 0, minutos = 0] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

// Día ISO de la semana (1 = lunes … 7 = domingo) de una fecha de calendario "AAAA-MM-DD".
export function diaSemanaDe(dia: string): number {
  const [anio = 1970, mes = 1, numero = 1] = dia.split('-').map(Number);
  const domingoCero = new Date(Date.UTC(anio, mes - 1, numero)).getUTCDay();
  return domingoCero === 0 ? 7 : domingoCero;
}
