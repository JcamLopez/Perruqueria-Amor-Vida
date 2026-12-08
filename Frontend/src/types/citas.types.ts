export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'ATENDIDA' | 'CANCELADA';
export type FranjaCita = 'MANANA' | 'TARDE';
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
  franja: FranjaCita;
  // Trampa para bots: siempre vacía en el formulario real.
  sitioWeb?: string;
}

// Lo único que devuelve la solicitud pública.
export interface CitaCreada {
  codigo: string;
  estado: EstadoCita;
  fechaSolicitada: string;
  franja: FranjaCita;
  nombreMascota: string;
  servicios: string[];
  paquete: string | null;
  estimado: number;
}

export interface Cita extends CitaCreada {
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
}

export interface FiltrosCitas {
  estado?: EstadoCita;
  busqueda?: string;
  desde?: string;
  hasta?: string;
  direccion?: 'asc' | 'desc';
  pagina: number;
  porPagina: number;
}

export type AccionCita =
  | { accion: 'CONFIRMAR'; horaConfirmada: string | null; notasInternas?: string | null }
  | {
      accion: 'REPROGRAMAR';
      fechaSolicitada: string;
      franja: FranjaCita;
      horaConfirmada: string | null;
      notasInternas?: string | null;
    }
  | { accion: 'CANCELAR'; notasInternas?: string | null }
  | { accion: 'ATENDER'; notasInternas?: string | null }
  | { accion: 'NOTAS'; notasInternas: string | null };
