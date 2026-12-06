import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AccesoDenegado } from '../components/AccesoDenegado';
import { CargandoPantalla } from '../components/ui/Spinner';
import type { ClavePermiso } from '../config/permisos';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  // Clave de permiso requerida. Sin ella, basta con tener sesión activa.
  permiso?: ClavePermiso;
  children?: ReactNode;
}

export function ProtectedRoute({ permiso, children }: ProtectedRouteProps) {
  const { usuario, cargando, tienePermiso } = useAuth();
  const ubicacion = useLocation();

  if (cargando) {
    return <CargandoPantalla etiqueta="Verificando tu sesión" />;
  }

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  }

  if (permiso && !tienePermiso(permiso)) {
    return <AccesoDenegado />;
  }

  return children ?? <Outlet />;
}
