import type { Edad } from '../types/mascotas.types';

const formatoFecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
const formatoFechaHora = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

// Fecha de calendario "AAAA-MM-DD" (sin zona horaria) → "2 de diciembre de 2026".
export function formatearFechaCalendario(valor: string): string {
  const [anio, mes, dia] = valor.split('-').map(Number);
  if (!anio || !mes || !dia) return valor;
  return formatoFecha.format(new Date(anio, mes - 1, dia));
}

// Instante ISO → "2 de diciembre de 2026" en la hora local.
export function formatearFecha(valor: string): string {
  return formatoFecha.format(new Date(valor));
}

// Instante ISO → "2 de diciembre de 2026, 3:45 p. m." en la hora local.
export function formatearFechaHora(valor: string): string {
  return formatoFechaHora.format(new Date(valor));
}

// Edad calculada por el servidor → "2 años y 3 meses", "8 meses", "Menos de un mes".
export function formatearEdad(edad: Edad): string {
  const partes: string[] = [];
  if (edad.anios > 0) partes.push(`${edad.anios} ${edad.anios === 1 ? 'año' : 'años'}`);
  if (edad.meses > 0) partes.push(`${edad.meses} ${edad.meses === 1 ? 'mes' : 'meses'}`);
  return partes.length > 0 ? partes.join(' y ') : 'Menos de un mes';
}

// Fecha de hoy en formato AAAA-MM-DD (hora local), para el máximo de un input date.
export function hoyCalendario(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// Instante → "AAAA-MM-DDTHH:mm" en hora local, para un input datetime-local.
export function aEntradaFechaHora(fecha: Date): string {
  const dos = (numero: number) => String(numero).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}

// Valor de un input datetime-local → instante ISO; undefined si está incompleto.
export function deEntradaFechaHora(valor: string): string | undefined {
  const fecha = new Date(valor);
  return valor === '' || Number.isNaN(fecha.getTime()) ? undefined : fecha.toISOString();
}
