export interface Permiso {
  id: number;
  clave: string;
  modulo: string;
  descripcion: string;
}

export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  esSistema: boolean;
  activo: boolean;
  permisos: Permiso[];
}

export interface RolPayload {
  nombre: string;
  descripcion: string | null;
  permisoIds: number[];
}

export interface GrupoPermisos {
  modulo: string;
  permisos: Permiso[];
}
