import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { PERMISOS } from '../config/permisos';
import { PanelLayout } from '../layouts/PanelLayout';
import { LoginPage } from '../pages/LoginPage';
import { NoEncontradoPage } from '../pages/NoEncontradoPage';
import { CategoriasPage } from '../pages/panel/CategoriasPage';
import { FidelizacionEntregasPage } from '../pages/panel/FidelizacionEntregasPage';
import { FidelizacionPage } from '../pages/panel/FidelizacionPage';
import { FidelizacionProgresoPage } from '../pages/panel/FidelizacionProgresoPage';
import { DashboardPage } from '../pages/panel/DashboardPage';
import { InicioPanelPage } from '../pages/panel/InicioPanelPage';
import { MascotaFichaPage } from '../pages/panel/MascotaFichaPage';
import { MascotasPage } from '../pages/panel/MascotasPage';
import { OrdenDetallePage } from '../pages/panel/OrdenDetallePage';
import { OrdenesPage } from '../pages/panel/OrdenesPage';
import { OrdenFormPage } from '../pages/panel/OrdenFormPage';
import { PaquetesPage } from '../pages/panel/PaquetesPage';
import { ProductosPage } from '../pages/panel/ProductosPage';
import { PromocionesPage } from '../pages/panel/PromocionesPage';
import { PropietarioDetallePage } from '../pages/panel/PropietarioDetallePage';
import { PropietariosPage } from '../pages/panel/PropietariosPage';
import { RolesPage } from '../pages/panel/RolesPage';
import { ServiciosPage } from '../pages/panel/ServiciosPage';
import { UsuariosPage } from '../pages/panel/UsuariosPage';
import { VentaDetallePage } from '../pages/panel/VentaDetallePage';
import { VentaNuevaPage } from '../pages/panel/VentaNuevaPage';
import { VentasPage } from '../pages/panel/VentasPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RedirigirInicio } from './RedirigirInicio';
import { SoloInvitadoRoute } from './SoloInvitadoRoute';

const router = createBrowserRouter([
  // Temporal hasta la Fase 5 (vitrina pública).
  { path: '/', element: <Navigate to="/panel" replace /> },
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
  return <RouterProvider router={router} />;
}
