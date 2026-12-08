import type { Cita, CitaCreada, EstadoCita, FranjaCita, TamanoMascota } from '../types/citas.types';
import { formatearFechaCalendario } from './fechas';
import { enlaceWhatsapp, normalizarWhatsapp } from './whatsapp';

export const ETIQUETA_FRANJA: Readonly<Record<FranjaCita, string>> = { MANANA: 'Mañana', TARDE: 'Tarde' };
export const AYUDA_FRANJA: Readonly<Record<FranjaCita, string>> = { MANANA: 'Antes del mediodía', TARDE: 'Después del mediodía' };
export const ETIQUETA_TAMANO: Readonly<Record<TamanoMascota, string>> = {
  PEQUENO: 'Pequeño',
  MEDIANO: 'Mediano',
  GRANDE: 'Grande',
};
export const ETIQUETA_ESTADO_CITA: Readonly<Record<EstadoCita, string>> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  ATENDIDA: 'Atendida',
  CANCELADA: 'Cancelada',
};

// "viernes 11 de diciembre de 2026, a las 9:30" o "…, en la mañana".
export function textoCuando(cita: Pick<Cita, 'fechaSolicitada' | 'franja'> & { horaConfirmada?: string | null }): string {
  const [anio, mes, dia] = cita.fechaSolicitada.split('-').map(Number);
  const diaSemana =
    anio && mes && dia ? new Intl.DateTimeFormat('es-CO', { weekday: 'long' }).format(new Date(anio, mes - 1, dia)) : '';
  const fecha = `${diaSemana} ${formatearFechaCalendario(cita.fechaSolicitada)}`.trim();
  return cita.horaConfirmada
    ? `${fecha}, a las ${cita.horaConfirmada}`
    : `${fecha}, en la ${ETIQUETA_FRANJA[cita.franja].toLowerCase()}`;
}

export const textoItems = (cita: Pick<CitaCreada, 'servicios' | 'paquete'>) =>
  cita.paquete ? `Paquete ${cita.paquete}` : cita.servicios.join(', ');

// Del cliente hacia el negocio, tras solicitar.
export function mensajeResumenSolicitud(cita: CitaCreada): string {
  return `Hola, acabo de solicitar una cita (código ${cita.codigo}) para ${cita.nombreMascota} el ${textoCuando(cita)}: ${textoItems(cita)}. ¿Me la confirman?`;
}

// Del negocio hacia el cliente, desde el panel. null si el teléfono no sirve para WhatsApp.
export function enlaceConfirmacionCliente(cita: Cita, negocio: string): string | null {
  const numero = normalizarWhatsapp(cita.telefono);
  if (!numero) return null;
  const nombre = cita.nombreCliente.split(' ')[0] ?? cita.nombreCliente;
  return enlaceWhatsapp(
    numero,
    `Hola ${nombre}, confirmamos la cita de ${cita.nombreMascota} en ${negocio} para el ${textoCuando(cita)} (${textoItems(cita)}). Código ${cita.codigo}. ¡Te esperamos!`,
  );
}

// Ítem preseleccionado al llegar a /agendar.
export interface SeleccionAgendar {
  tipo: 'SERVICIO' | 'PAQUETE';
  id: number;
}

const formatoHoraBogota = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', hour: 'numeric', hourCycle: 'h23' });
const formatoDiaBogota = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' });

// Día y hora del negocio (Colombia), sin importar la zona del visitante.
export const diaNegocio = (instante: Date = new Date()) => formatoDiaBogota.format(instante);
export const horaNegocio = (instante: Date = new Date()) => Number(formatoHoraBogota.format(instante));
// Hora desde la que ya no se puede pedir cada franja para hoy (igual que el servidor).
export const CIERRE_FRANJA: Readonly<Record<FranjaCita, number>> = { MANANA: 12, TARDE: 17 };
export const DIAS_MAXIMOS_ANTICIPACION = 60;
