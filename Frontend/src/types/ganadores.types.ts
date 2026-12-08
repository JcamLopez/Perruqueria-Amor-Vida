export type CategoriaGanador = 'SEMANAL' | 'MENSUAL' | 'ANUAL' | 'RETO';

// Lo que publica /api/publico/catalogo (sin campaña ni estados internos).
export interface GanadorPublico {
  id: number;
  nombreGanador: string;
  nombreMascota: string | null;
  premio: string;
  categoriaPeriodo: CategoriaGanador;
  etiquetaPeriodo: string | null;
  mensaje: string | null;
  imagenUrl: string | null;
  // Día calendario AAAA-MM-DD.
  fechaEntrega: string;
}

export interface Ganador extends GanadorPublico {
  campanaId: number | null;
  autorizacionCliente: boolean;
  // Último día en la página (AAAA-MM-DD); null = sin límite.
  visibleHasta: string | null;
  // Calculado en el servidor: ya pasó su último día.
  expirado: boolean;
  orden: number;
  visiblePublico: boolean;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface ActualizarGanadorPayload {
  nombreGanador: string;
  nombreMascota: string | null;
  premio: string;
  categoriaPeriodo: CategoriaGanador;
  etiquetaPeriodo: string | null;
  campanaId: number | null;
  mensaje: string | null;
  fechaEntrega: string;
  visiblePublico: boolean;
  visibleHasta: string | null;
}

export type CrearGanadorPayload = ActualizarGanadorPayload & { autorizacionCliente: boolean };
