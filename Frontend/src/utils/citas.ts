import type { Cita, CitaCreada, EstadoCita, TamanoMascota } from '../types/citas.types';
import { formatearFechaCalendario } from './fechas';
import { enlaceWhatsapp, normalizarWhatsapp } from './whatsapp';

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

// "13:30" → "1:30 p. m." (hora de Colombia, como la lee el cliente).
export function formatearHora(hora: string): string {
  const [horas = 0, minutos = 0] = hora.split(':').map(Number);
  const sufijo = horas < 12 ? 'a. m.' : 'p. m.';
  return `${horas % 12 === 0 ? 12 : horas % 12}:${String(minutos).padStart(2, '0')} ${sufijo}`;
}

const DIA_CORTO = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'] as const;

// Día de la semana de "AAAA-MM-DD" (1 = lunes … 7 = domingo).
export function diaSemanaDe(dia: string): number {
  const [anio = 1970, mes = 1, numero = 1] = dia.split('-').map(Number);
  const domingoCero = new Date(Date.UTC(anio, mes - 1, numero)).getUTCDay();
  return domingoCero === 0 ? 7 : domingoCero;
}

// [1, 2, 3] → "Atiende lun, mar, mié"
export const textoDias = (dias: number[]) => `Atiende ${dias.map((dia) => DIA_CORTO[dia - 1]).join(', ')}`;

// "viernes 11 de diciembre de 2026".
export function textoCuando(cita: Pick<Cita, 'fechaSolicitada'>): string {
  const [anio, mes, dia] = cita.fechaSolicitada.split('-').map(Number);
  const diaSemana =
    anio && mes && dia ? new Intl.DateTimeFormat('es-CO', { weekday: 'long' }).format(new Date(anio, mes - 1, dia)) : '';
  return `${diaSemana} ${formatearFechaCalendario(cita.fechaSolicitada)}`.trim();
}

export const textoItems = (cita: Pick<CitaCreada, 'servicios' | 'paquete'>) =>
  cita.paquete ? `Paquete ${cita.paquete}` : cita.servicios.join(', ');

// Del cliente hacia el negocio, tras solicitar.
export function mensajeResumenSolicitud(cita: CitaCreada): string {
  const con = cita.trabajador ? ` con ${cita.trabajador.nombrePublico}` : '';
  return `Hola, acabo de solicitar una cita (código ${cita.codigo}) para ${cita.nombreMascota} el ${textoCuando(cita)}${con}: ${textoItems(cita)}. ¿Me la confirman?`;
}

const primerNombre = (cita: Cita) => cita.nombreCliente.split(' ')[0] ?? cita.nombreCliente;

// Del negocio hacia el cliente al confirmar. null si el teléfono no sirve para WhatsApp.
export function enlaceConfirmacionCliente(cita: Cita, negocio: string, horaEntrega: string | null): string | null {
  const numero = normalizarWhatsapp(cita.telefono);
  if (!numero) return null;
  const antes = horaEntrega ? ` antes de las ${formatearHora(horaEntrega).replace(/\.$/, '')}.` : '.';
  const atiende = cita.trabajador ? ` Te atiende ${cita.trabajador.nombrePublico}.` : '';
  return enlaceWhatsapp(
    numero,
    `Hola ${primerNombre(cita)}, confirmamos la cita de ${cita.nombreMascota} en ${negocio} (${textoItems(cita)}). Trae a ${cita.nombreMascota} el ${textoCuando(cita)}${antes}${atiende} Código ${cita.codigo}. ¡Te esperamos!`,
  );
}

// Solo para rechazar una solicitud pendiente. El enlace usa el dominio donde está el sitio.
export function enlaceSinCupo(cita: Cita, negocio: string): string | null {
  const numero = normalizarWhatsapp(cita.telefono);
  if (!numero) return null;
  const agendar = `${window.location.origin}/agendar`;
  const motivo = cita.trabajador
    ? `${cita.trabajador.nombrePublico} no tiene cupo para ${cita.nombreMascota} el ${textoCuando(cita)}, por la hora o porque ya está lleno. Vuelve a reservar con otro profesional`
    : `no tenemos cupo para ${cita.nombreMascota} el ${textoCuando(cita)}, por la hora o porque ya está lleno. Vuelve a hacer tu reserva`;
  return enlaceWhatsapp(numero, `Hola ${primerNombre(cita)}, te escribimos de ${negocio}: ${motivo}: ${agendar}`);
}

// Ítem preseleccionado al llegar a /agendar.
export interface SeleccionAgendar {
  tipo: 'SERVICIO' | 'PAQUETE';
  id: number;
}

const formatoHoraBogota = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Bogota',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const formatoDiaBogota = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' });

// Día y hora del negocio (Colombia), sin importar la zona del visitante.
export const diaNegocio = (instante: Date = new Date()) => formatoDiaBogota.format(instante);
// "HH:mm", para compararla con la hora límite de reservas.
export const horaNegocio = (instante: Date = new Date()) => formatoHoraBogota.format(instante);
export const DIAS_MAXIMOS_ANTICIPACION = 60;
