import { Navigate, Outlet } from 'react-router-dom';
import { CargandoPantalla } from '../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';

// Rutas solo para visitantes sin sesión (p. ej. /login). Con sesión activa, lleva al panel.
export function SoloInvitadoRoute() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return <CargandoPantalla etiqueta="Verificando tu sesión" />;
  }

  if (usuario) {
    return <Navigate to="/panel" replace />;
  }

  return <Outlet />;
}
