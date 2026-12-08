// Claves de permiso que consume el Frontend. Los roles son dinámicos: la UI siempre
// valida por clave de permiso y nunca por nombre de rol.
export const PERMISOS = {
  dashboardVer: 'dashboard.ver',
  propietariosGestionar: 'propietarios.gestionar',
  mascotasGestionar: 'mascotas.gestionar',
  ordenesGestionar: 'ordenes.gestionar',
  citasGestionar: 'citas.gestionar',
  catalogoVer: 'catalogo.ver',
  serviciosGestionar: 'servicios.gestionar',
  paquetesGestionar: 'paquetes.gestionar',
  promocionesGestionar: 'promociones.gestionar',
  productosVer: 'productos.ver',
  productosGestionar: 'productos.gestionar',
  categoriasGestionar: 'categorias.gestionar',
  ventasRegistrar: 'ventas.registrar',
  fidelizacionGestionar: 'fidelizacion.gestionar',
  fidelizacionRedimir: 'fidelizacion.redimir',
  usuariosGestionar: 'usuarios.gestionar',
  rolesGestionar: 'roles.gestionar',
  configuracionGestionar: 'configuracion.gestionar',
} as const;

export type ClavePermiso = (typeof PERMISOS)[keyof typeof PERMISOS];
