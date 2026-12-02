import {
  ChartColumn,
  ClipboardList,
  Gift,
  House,
  type LucideIcon,
  Package,
  PawPrint,
  Scissors,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { PERMISOS, type ClavePermiso } from './permisos';

export interface ItemNavegacion {
  etiqueta: string;
  descripcion: string;
  ruta: string;
  icono: LucideIcon;
  // El ítem se muestra si el usuario tiene al menos uno de estos permisos. Vacío = cualquier sesión.
  permisos: ClavePermiso[];
  // false = módulo de una fase futura: se muestra deshabilitado como "Próximamente".
  disponible: boolean;
}

export const NAVEGACION_PANEL: ItemNavegacion[] = [
  {
    etiqueta: 'Inicio',
    descripcion: 'Resumen y accesos rápidos',
    ruta: '/panel',
    icono: House,
    permisos: [],
    disponible: true,
  },
  {
    etiqueta: 'Usuarios',
    descripcion: 'Cuentas del personal, roles asignados y contraseñas',
    ruta: '/panel/usuarios',
    icono: Users,
    permisos: [PERMISOS.usuariosGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Roles y permisos',
    descripcion: 'Qué puede hacer cada perfil del equipo',
    ruta: '/panel/roles',
    icono: ShieldCheck,
    permisos: [PERMISOS.rolesGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Clientes y mascotas',
    descripcion: 'Propietarios, fichas y consentimientos',
    ruta: '/panel/clientes',
    icono: PawPrint,
    permisos: [PERMISOS.propietariosGestionar, PERMISOS.mascotasGestionar],
    disponible: false,
  },
  {
    etiqueta: 'Órdenes de servicio',
    descripcion: 'Atenciones del día y su estado',
    ruta: '/panel/ordenes',
    icono: ClipboardList,
    permisos: [PERMISOS.ordenesGestionar],
    disponible: false,
  },
  {
    etiqueta: 'Servicios y paquetes',
    descripcion: 'Catálogo, paquetes y promociones',
    ruta: '/panel/servicios',
    icono: Scissors,
    permisos: [
      PERMISOS.catalogoVer,
      PERMISOS.serviciosGestionar,
      PERMISOS.paquetesGestionar,
      PERMISOS.promocionesGestionar,
    ],
    disponible: false,
  },
  {
    etiqueta: 'Inventario',
    descripcion: 'Productos, categorías y stock',
    ruta: '/panel/inventario',
    icono: Package,
    permisos: [PERMISOS.productosVer, PERMISOS.productosGestionar, PERMISOS.categoriasGestionar],
    disponible: false,
  },
  {
    etiqueta: 'Ventas',
    descripcion: 'Cobro unificado de servicios y productos',
    ruta: '/panel/ventas',
    icono: ShoppingBag,
    permisos: [PERMISOS.ventasRegistrar],
    disponible: false,
  },
  {
    etiqueta: 'Fidelización',
    descripcion: 'Campañas, metas y premios',
    ruta: '/panel/fidelizacion',
    icono: Gift,
    permisos: [PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir],
    disponible: false,
  },
  {
    etiqueta: 'Dashboard',
    descripcion: 'Ventas e ingresos por periodo',
    ruta: '/panel/dashboard',
    icono: ChartColumn,
    permisos: [PERMISOS.dashboardVer],
    disponible: false,
  },
  {
    etiqueta: 'Datos del negocio',
    descripcion: 'Dirección, horarios y contacto público',
    ruta: '/panel/configuracion',
    icono: Settings,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: false,
  },
];

export function filtrarNavegacion(
  tienePermiso: (clave: string) => boolean,
): { disponibles: ItemNavegacion[]; proximos: ItemNavegacion[] } {
  const visibles = NAVEGACION_PANEL.filter(
    (item) => item.permisos.length === 0 || item.permisos.some((clave) => tienePermiso(clave)),
  );
  return {
    disponibles: visibles.filter((item) => item.disponible),
    proximos: visibles.filter((item) => !item.disponible),
  };
}
