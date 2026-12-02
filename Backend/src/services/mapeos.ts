// Transforman entidades de Prisma a la forma pública de la API.
// Nunca incluyen passwordHash.

export interface UsuarioConRol {
  id: number;
  nombreCompleto: string;
  correo: string;
  activo: boolean;
  creadoEn: Date;
  rol: { id: number; nombre: string; esSistema: boolean; activo: boolean };
}

export interface PermisoPlano {
  id: number;
  clave: string;
  modulo: string;
  descripcion: string;
}

export interface RolConPermisos {
  id: number;
  nombre: string;
  descripcion: string | null;
  esSistema: boolean;
  activo: boolean;
  permisos: Array<{ permiso: PermisoPlano }>;
}

export function mapearUsuario(usuario: UsuarioConRol) {
  return {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    activo: usuario.activo,
    creadoEn: usuario.creadoEn,
    rol: {
      id: usuario.rol.id,
      nombre: usuario.rol.nombre,
      esSistema: usuario.rol.esSistema,
      activo: usuario.rol.activo,
    },
  };
}

export function mapearRol(rol: RolConPermisos) {
  return {
    id: rol.id,
    nombre: rol.nombre,
    descripcion: rol.descripcion,
    esSistema: rol.esSistema,
    activo: rol.activo,
    permisos: rol.permisos.map((relacion) => relacion.permiso),
  };
}
