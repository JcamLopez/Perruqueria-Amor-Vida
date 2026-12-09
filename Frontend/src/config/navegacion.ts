import {
  BadgePercent,
  CalendarClock,
  ChartColumn,
  ClipboardList,
  UsersRound,
  Contact,
  Gift,
  HeartHandshake,
  House,
  Images,
  Layers,
  type LucideIcon,
  Newspaper,
  Package,
  PawPrint,
  Scissors,
  Settings,
  Trophy,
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
  // Contador que se muestra junto a la etiqueta (p. ej. citas pendientes).
  insignia?: 'citasPendientes';
}

export const NAVEGACION_PANEL: ItemNavegacion[] = [
  {
    etiqueta: 'Inicio',
    descripcion: 'Resumen y accesos rápidos',
    ruta: '/panel/inicio',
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
    etiqueta: 'Equipo',
    descripcion: 'Trabajadores, perfil para la agenda y horario semanal',
    ruta: '/panel/trabajadores',
    icono: UsersRound,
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
    etiqueta: 'Propietarios',
    descripcion: 'Clientes por documento y sus mascotas',
    ruta: '/panel/propietarios',
    icono: Contact,
    permisos: [PERMISOS.propietariosGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Mascotas',
    descripcion: 'Fichas, alertas de comportamiento y consentimientos',
    ruta: '/panel/mascotas',
    icono: PawPrint,
    permisos: [PERMISOS.mascotasGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Citas',
    descripcion: 'Solicitudes de la página pública',
    ruta: '/panel/citas',
    icono: CalendarClock,
    permisos: [PERMISOS.citasGestionar],
    disponible: true,
    insignia: 'citasPendientes',
  },
  {
    etiqueta: 'Órdenes de servicio',
    descripcion: 'Atenciones del día y su estado',
    ruta: '/panel/ordenes',
    icono: ClipboardList,
    permisos: [PERMISOS.ordenesGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Servicios',
    descripcion: 'Catálogo de servicios, precios e imágenes',
    ruta: '/panel/servicios',
    icono: Scissors,
    permisos: [PERMISOS.catalogoVer],
    disponible: true,
  },
  {
    etiqueta: 'Paquetes',
    descripcion: 'Combinaciones de servicios con precio especial',
    ruta: '/panel/paquetes',
    icono: Layers,
    permisos: [PERMISOS.catalogoVer],
    disponible: true,
  },
  {
    etiqueta: 'Promociones',
    descripcion: 'Descuentos, precios especiales y 2x1',
    ruta: '/panel/promociones',
    icono: BadgePercent,
    permisos: [PERMISOS.catalogoVer],
    disponible: true,
  },
  {
    etiqueta: 'Productos',
    descripcion: 'Precios, existencias y categorías',
    ruta: '/panel/productos',
    icono: Package,
    permisos: [PERMISOS.productosVer, PERMISOS.productosGestionar, PERMISOS.categoriasGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Ventas',
    descripcion: 'Cobro unificado de servicios y productos',
    ruta: '/panel/ventas',
    icono: ShoppingBag,
    permisos: [PERMISOS.ventasRegistrar],
    disponible: true,
  },
  {
    etiqueta: 'Fidelización',
    descripcion: 'Campañas, metas y premios',
    ruta: '/panel/fidelizacion',
    icono: Gift,
    permisos: [PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir],
    disponible: true,
  },
  {
    etiqueta: 'Dashboard',
    descripcion: 'Ventas e ingresos por periodo',
    ruta: '/panel/dashboard',
    icono: ChartColumn,
    permisos: [PERMISOS.dashboardVer],
    disponible: true,
  },
  {
    etiqueta: 'Galería',
    descripcion: 'Transformaciones y videos de la página pública',
    ruta: '/panel/galeria',
    icono: Images,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Ganadores',
    descripcion: 'Muro de ganadores de la página pública',
    ruta: '/panel/ganadores',
    icono: Trophy,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Adopción',
    descripcion: 'Animales que buscan hogar en la página pública',
    ruta: '/panel/adopcion',
    icono: HeartHandshake,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Noticias',
    descripcion: 'Novedades y consejos de la página pública',
    ruta: '/panel/noticias',
    icono: Newspaper,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: true,
  },
  {
    etiqueta: 'Datos del negocio',
    descripcion: 'Dirección, horarios y contacto público',
    ruta: '/panel/datos-negocio',
    icono: Settings,
    permisos: [PERMISOS.configuracionGestionar],
    disponible: true,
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
