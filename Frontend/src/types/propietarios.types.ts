import type { MascotaResumen } from './mascotas.types';

export interface Propietario {
  id: number;
  documento: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface PropietarioListado extends Propietario {
  totalMascotasActivas: number;
}

export interface PropietarioDetalle extends Propietario {
  mascotas: MascotaResumen[];
}

export interface FiltrosPropietarios {
  q?: string;
  activo?: boolean;
  pagina: number;
  porPagina: number;
}

export interface PropietarioPayload {
  documento: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
  direccion: string;
}

// Respuesta de PATCH /propietarios/:id/estado: incluye cuántas mascotas se desactivaron en cascada.
export interface ResultadoCambioEstadoPropietario extends Propietario {
  mascotasDesactivadas: number;
}
