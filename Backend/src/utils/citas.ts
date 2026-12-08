import { randomInt } from 'node:crypto';
import type { EstadoCita, FranjaCita } from '@prisma/client';
import { ZONA_HORARIA_NEGOCIO } from './promociones.js';

// Sin letras ni números que se confunden al dictarlos (O/0, I/1/L).
const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generarCodigoCita(): string {
  let codigo = 'CIT-';
  for (let i = 0; i < 6; i += 1) codigo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  return codigo;
}

// Hora (0-23) que es en el negocio en el instante indicado.
const formatoHora = new Intl.DateTimeFormat('en-US', { timeZone: ZONA_HORARIA_NEGOCIO, hour: 'numeric', hourCycle: 'h23' });
export function horaDeNegocio(instante: Date = new Date()): number {
  return Number(formatoHora.format(instante));
}

// Hora a partir de la cual la franja de hoy ya no se puede pedir.
export const CIERRE_FRANJA: Readonly<Record<FranjaCita, number>> = { MANANA: 12, TARDE: 17 };

export const ETIQUETA_FRANJA: Readonly<Record<FranjaCita, string>> = { MANANA: 'Mañana', TARDE: 'Tarde' };

// Estados desde los que se permite cada acción del panel.
export const TRANSICIONES_CITA = {
  CONFIRMAR: ['PENDIENTE'],
  REPROGRAMAR: ['PENDIENTE', 'CONFIRMADA'],
  CANCELAR: ['PENDIENTE', 'CONFIRMADA'],
  ATENDER: ['CONFIRMADA'],
  NOTAS: ['PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA'],
} as const satisfies Record<string, readonly EstadoCita[]>;

export const DIAS_MAXIMOS_ANTICIPACION = 60;
