export interface CrearUsuarioPayload {
  nombreCompleto: string;
  correo: string;
  rolId: number;
  password: string;
}

export interface ActualizarUsuarioPayload {
  nombreCompleto: string;
  correo: string;
  rolId?: number;
}

export interface RestablecerPasswordPayload {
  password: string;
}
