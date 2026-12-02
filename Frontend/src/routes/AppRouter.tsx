import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { PERMISOS } from '../config/permisos';
import { PanelLayout } from '../layouts/PanelLayout';
import { LoginPage } from '../pages/LoginPage';
import { NoEncontradoPage } from '../pages/NoEncontradoPage';
import { InicioPanelPage } from '../pages/panel/InicioPanelPage';
import { RolesPage } from '../pages/panel/RolesPage';
import { UsuariosPage } from '../pages/panel/UsuariosPage';
import { ProtectedRoute } from './ProtectedRoute';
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
      { index: true, element: <InicioPanelPage /> },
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
      { path: '*', element: <NoEncontradoPage dentroDelPanel /> },
    ],
  },
  { path: '*', element: <NoEncontradoPage /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
