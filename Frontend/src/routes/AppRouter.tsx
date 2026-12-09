import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Spinner } from '../components/ui/Spinner';
import { PERMISOS } from '../config/permisos';
import { InicioPublicoPage } from '../pages/InicioPublicoPage';
import { NoEncontradoPage } from '../pages/NoEncontradoPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RedirigirInicio } from './RedirigirInicio';
import { SoloInvitadoRoute } from './SoloInvitadoRoute';

// El panel y el login se cargan solo cuando se visitan: la página pública queda liviana.
const PaginaAgendar = lazy(() => import('../pages/PaginaAgendar').then((m) => ({ default: m.PaginaAgendar })));
const PaginaAdopcion = lazy(() => import('../pages/PaginaAdopcion').then((m) => ({ default: m.PaginaAdopcion })));
const PaginaNoticias = lazy(() => import('../pages/PaginaNoticias').then((m) => ({ default: m.PaginaNoticias })));
const PaginaNoticia = lazy(() => import('../pages/PaginaNoticia').then((m) => ({ default: m.PaginaNoticia })));
const NoticiasPage = lazy(() => import('../pages/panel/NoticiasPage').then((m) => ({ default: m.NoticiasPage })));
const PanelLayout = lazy(() => import('../layouts/PanelLayout').then((m) => ({ default: m.PanelLayout })));
const LoginPage = lazy(() => import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const AdopcionPage = lazy(() => import('../pages/panel/AdopcionPage').then((m) => ({ default: m.AdopcionPage })));
const CategoriasPage = lazy(() => import('../pages/panel/CategoriasPage').then((m) => ({ default: m.CategoriasPage })));
const FidelizacionEntregasPage = lazy(() => import('../pages/panel/FidelizacionEntregasPage').then((m) => ({ default: m.FidelizacionEntregasPage })));
const FidelizacionPage = lazy(() => import('../pages/panel/FidelizacionPage').then((m) => ({ default: m.FidelizacionPage })));
const FidelizacionProgresoPage = lazy(() => import('../pages/panel/FidelizacionProgresoPage').then((m) => ({ default: m.FidelizacionProgresoPage })));
const DashboardPage = lazy(() => import('../pages/panel/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const InicioPanelPage = lazy(() => import('../pages/panel/InicioPanelPage').then((m) => ({ default: m.InicioPanelPage })));
const MascotaFichaPage = lazy(() => import('../pages/panel/MascotaFichaPage').then((m) => ({ default: m.MascotaFichaPage })));
const MascotasPage = lazy(() => import('../pages/panel/MascotasPage').then((m) => ({ default: m.MascotasPage })));
const OrdenDetallePage = lazy(() => import('../pages/panel/OrdenDetallePage').then((m) => ({ default: m.OrdenDetallePage })));
const CitasPage = lazy(() => import('../pages/panel/CitasPage').then((m) => ({ default: m.CitasPage })));
const OrdenesPage = lazy(() => import('../pages/panel/OrdenesPage').then((m) => ({ default: m.OrdenesPage })));
const OrdenFormPage = lazy(() => import('../pages/panel/OrdenFormPage').then((m) => ({ default: m.OrdenFormPage })));
const PaquetesPage = lazy(() => import('../pages/panel/PaquetesPage').then((m) => ({ default: m.PaquetesPage })));
const ProductosPage = lazy(() => import('../pages/panel/ProductosPage').then((m) => ({ default: m.ProductosPage })));
const PromocionesPage = lazy(() => import('../pages/panel/PromocionesPage').then((m) => ({ default: m.PromocionesPage })));
const PropietarioDetallePage = lazy(() => import('../pages/panel/PropietarioDetallePage').then((m) => ({ default: m.PropietarioDetallePage })));
const PropietariosPage = lazy(() => import('../pages/panel/PropietariosPage').then((m) => ({ default: m.PropietariosPage })));
const RolesPage = lazy(() => import('../pages/panel/RolesPage').then((m) => ({ default: m.RolesPage })));
const ServiciosPage = lazy(() => import('../pages/panel/ServiciosPage').then((m) => ({ default: m.ServiciosPage })));
const UsuariosPage = lazy(() => import('../pages/panel/UsuariosPage').then((m) => ({ default: m.UsuariosPage })));
const TrabajadoresPage = lazy(() =>
  import('../pages/panel/TrabajadoresPage').then((m) => ({ default: m.TrabajadoresPage })),
);
const VentaDetallePage = lazy(() => import('../pages/panel/VentaDetallePage').then((m) => ({ default: m.VentaDetallePage })));
const VentaNuevaPage = lazy(() => import('../pages/panel/VentaNuevaPage').then((m) => ({ default: m.VentaNuevaPage })));
const VentasPage = lazy(() => import('../pages/panel/VentasPage').then((m) => ({ default: m.VentasPage })));
const GaleriaPage = lazy(() => import('../pages/panel/GaleriaPage').then((m) => ({ default: m.GaleriaPage })));
const GanadoresPage = lazy(() => import('../pages/panel/GanadoresPage').then((m) => ({ default: m.GanadoresPage })));
const DatosNegocioPage = lazy(() => import('../pages/panel/DatosNegocioPage').then((m) => ({ default: m.DatosNegocioPage })));

const router = createBrowserRouter([
  { path: '/', element: <InicioPublicoPage /> },
  { path: '/agendar', element: <PaginaAgendar /> },
  { path: '/adopcion', element: <PaginaAdopcion /> },
  { path: '/noticias', element: <PaginaNoticias /> },
  { path: '/noticias/:slug', element: <PaginaNoticia /> },
  {
    element: <SoloInvitadoRoute />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    path: '/panel',
    element: (
      <ProtectedRoute>
        <PanelLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <RedirigirInicio /> },
      { path: 'inicio', element: <InicioPanelPage /> },
      {
        path: 'noticias',
        element: (
          <ProtectedRoute permiso={PERMISOS.configuracionGestionar}>
            <NoticiasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'adopcion',
        element: (
          <ProtectedRoute permiso={PERMISOS.configuracionGestionar}>
            <AdopcionPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ganadores',
        element: (
          <ProtectedRoute permiso={PERMISOS.configuracionGestionar}>
            <GanadoresPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'galeria',
        element: (
          <ProtectedRoute permiso={PERMISOS.configuracionGestionar}>
            <GaleriaPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'datos-negocio',
        element: (
          <ProtectedRoute permiso={PERMISOS.configuracionGestionar}>
            <DatosNegocioPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute permiso={PERMISOS.dashboardVer}>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'roles',
        element: (
          <ProtectedRoute permiso={PERMISOS.rolesGestionar}>
            <RolesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'usuarios',
        element: (
          <ProtectedRoute permiso={PERMISOS.usuariosGestionar}>
            <UsuariosPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'trabajadores',
        element: (
          <ProtectedRoute permiso={PERMISOS.usuariosGestionar}>
            <TrabajadoresPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'propietarios',
        element: (
          <ProtectedRoute permiso={PERMISOS.propietariosGestionar}>
            <PropietariosPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'propietarios/:id',
        element: (
          <ProtectedRoute permiso={PERMISOS.propietariosGestionar}>
            <PropietarioDetallePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'mascotas',
        element: (
          <ProtectedRoute permiso={PERMISOS.mascotasGestionar}>
            <MascotasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'mascotas/:id',
        element: (
          <ProtectedRoute permiso={PERMISOS.mascotasGestionar}>
            <MascotaFichaPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'citas',
        element: (
          <ProtectedRoute permiso={PERMISOS.citasGestionar}>
            <CitasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ordenes',
        element: (
          <ProtectedRoute permiso={PERMISOS.ordenesGestionar}>
            <OrdenesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ordenes/nueva',
        element: (
          <ProtectedRoute permiso={PERMISOS.ordenesGestionar}>
            <OrdenFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ordenes/:id',
        element: (
          <ProtectedRoute permiso={PERMISOS.ordenesGestionar}>
            <OrdenDetallePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ordenes/:id/editar',
        element: (
          <ProtectedRoute permiso={PERMISOS.ordenesGestionar}>
            <OrdenFormPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ventas',
        element: (
          <ProtectedRoute permiso={PERMISOS.ventasRegistrar}>
            <VentasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ventas/nueva',
        element: (
          <ProtectedRoute permiso={PERMISOS.ventasRegistrar}>
            <VentaNuevaPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'ventas/:id',
        element: (
          <ProtectedRoute permiso={PERMISOS.ventasRegistrar}>
            <VentaDetallePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'fidelizacion',
        element: (
          <ProtectedRoute algunPermiso={[PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]}>
            <FidelizacionPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'fidelizacion/progreso',
        element: (
          <ProtectedRoute algunPermiso={[PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]}>
            <FidelizacionProgresoPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'fidelizacion/entregas',
        element: (
          <ProtectedRoute algunPermiso={[PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]}>
            <FidelizacionEntregasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'productos',
        element: (
          <ProtectedRoute
            algunPermiso={[PERMISOS.productosVer, PERMISOS.productosGestionar, PERMISOS.categoriasGestionar]}
          >
            <ProductosPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'productos/categorias',
        element: (
          <ProtectedRoute permiso={PERMISOS.categoriasGestionar}>
            <CategoriasPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'servicios',
        element: (
          <ProtectedRoute permiso={PERMISOS.catalogoVer}>
            <ServiciosPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'paquetes',
        element: (
          <ProtectedRoute permiso={PERMISOS.catalogoVer}>
            <PaquetesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'promociones',
        element: (
          <ProtectedRoute permiso={PERMISOS.catalogoVer}>
            <PromocionesPage />
          </ProtectedRoute>
        ),
      },
      { path: '*', element: <NoEncontradoPage dentroDelPanel /> },
    ],
  },
  { path: '*', element: <NoEncontradoPage /> },
]);

export function AppRouter() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <Spinner etiqueta="Cargando" />
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  );
}
