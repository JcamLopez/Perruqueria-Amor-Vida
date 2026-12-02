export interface DetalleValidacion {
  campo: string;
  mensaje: string;
}

// Forma uniforme de los errores que responde error.middleware.ts del Backend.
export interface RespuestaErrorApi {
  ok: false;
  codigo: string;
  mensaje: string;
  detalles?: DetalleValidacion[];
}

export interface CambiarEstadoPayload {
  activo: boolean;
}
