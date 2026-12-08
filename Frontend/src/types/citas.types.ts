export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'ATENDIDA' | 'CANCELADA';
export type TamanoMascota = 'PEQUENO' | 'MEDIANO' | 'GRANDE';
export type EspecieCita = 'PERRO' | 'GATO';

export interface SolicitudCitaPayload {
  nombreCliente: string;
  telefono: string;
  documentoCliente: string | null;
  nombreMascota: string;
  especie: EspecieCita;
  tamano: TamanoMascota;
  observaciones: string | null;
  servicioIds: number[];
  paqueteId: number | null;
  fechaSolicitada: string;
  // null = cualquier profesional disponible.
  trabajadorId: number | null;
  // Trampa para bots: siempre vacía en el formulario real.
  sitioWeb?: string;
}

// Lo único que devuelve la solicitud pública.
export interface CitaCreada {
  codigo: string;
  estado: EstadoCita;
  fechaSolicitada: string;
  trabajador: { nombrePublico: string } | null;
  nombreMascota: string;
  servicios: string[];
  paquete: string | null;
  estimado: number;
  duracionMinutos: number | null;
}

export interface Cita extends Omit<CitaCreada, 'trabajador'> {
  id: number;
  nombreCliente: string;
  telefono: string;
  documentoCliente: string | null;
  especie: EspecieCita;
  tamano: TamanoMascota;
  observaciones: string | null;
  paqueteId: number | null;
  serviciosDetalle: Array<{ servicioId: number | null; nombre: string; precio: number }>;
  horaConfirmada: string | null;
  trabajador: { id: number; nombrePublico: string; fotoUrl: string | null; usuarioId: number } | null;
  notasInternas: string | null;
  gestionadoPor: { id: number; nombreCompleto: string } | null;
  ordenServicioId: number | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface ResumenCitas {
  pendientes: number;
  hoy: number;
  proximas: number;
  horaLimiteEntregaMascota: string | null;
}

export interface FiltrosCitas {
  estado?: EstadoCita;
  busqueda?: string;
  desde?: string;
  hasta?: string;
  direccion?: 'asc' | 'desc';
  trabajadorId?: number;
  mias?: boolean;
  pagina: number;
  porPagina: number;
}

export type AccionCita =
  | { accion: 'CONFIRMAR'; notasInternas?: string | null }
  | { accion: 'CANCELAR'; notasInternas?: string | null }
  | { accion: 'ATENDER'; notasInternas?: string | null }
  | { accion: 'NOTAS'; notasInternas: string | null };
