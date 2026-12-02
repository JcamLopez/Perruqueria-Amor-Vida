export interface RolResumen {
  id: number;
  nombre: string;
  esSistema: boolean;
  activo: boolean;
}

export interface Usuario {
  id: number;
  nombreCompleto: string;
  correo: string;
  activo: boolean;
  creadoEn: string;
  rol: RolResumen;
}

// Respuesta de POST /api/auth/login y GET /api/auth/me.
export interface SesionRespuesta {
  usuario: Usuario;
  permisos: string[];
}
