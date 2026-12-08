import type { Usuario } from './auth.types';

// Jornada de un día: 1 = lunes … 7 = domingo, horas "HH:mm" en hora de Colombia.
export interface Jornada {
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
  almuerzoInicio: string | null;
  almuerzoFin: string | null;
}

// Lo único que la página pública conoce de un trabajador.
export interface TrabajadorPublico {
  id: number;
  nombrePublico: string;
  especialidad: string | null;
  descripcion: string | null;
  fotoUrl: string | null;
}

// En /agendar además se conoce qué días atiende (1 = lunes … 7 = domingo), sin horas.
export interface TrabajadorAgenda extends TrabajadorPublico {
  diasAtencion: number[];
  // Cerró su día: no recibe solicitudes para hoy.
  cerradoHoy: boolean;
}

export interface Trabajador extends TrabajadorPublico {
  documento: string;
  telefono: string;
  atiendeCitas: boolean;
  usuario: Usuario;
  horarios: Jornada[];
  creadoEn: string;
  actualizadoEn: string;
}

// Para filtrar y asignar citas en el panel.
export interface TrabajadorDeCitas {
  id: number;
  nombrePublico: string;
  fotoUrl: string | null;
  usuarioId: number;
  asignable: boolean;
  cerradoHoy: boolean;
}

export interface PerfilTrabajadorPayload {
  documento: string;
  telefono: string;
  nombrePublico: string;
  especialidad: string | null;
  descripcion: string | null;
  atiendeCitas: boolean;
}

export type CrearTrabajadorPayload = PerfilTrabajadorPayload & {
  nombreCompleto: string;
  correo: string;
  password: string;
  rolId: number;
  horarios: Jornada[];
};

export type VincularTrabajadorPayload = PerfilTrabajadorPayload & { usuarioId: number; horarios: Jornada[] };

export type ActualizarTrabajadorPayload = PerfilTrabajadorPayload & {
  nombreCompleto: string;
  correo: string;
  rolId: number;
};
