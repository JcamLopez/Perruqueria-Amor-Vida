import { Navigate } from 'react-router-dom';
import { PERMISOS } from '../config/permisos';
import { usePermiso } from '../hooks/usePermiso';

// Página de entrada del panel: quien puede ver métricas aterriza en el dashboard; el resto, en Inicio.
export function RedirigirInicio() {
  const veDashboard = usePermiso(PERMISOS.dashboardVer);
  return <Navigate to={veDashboard ? '/panel/dashboard' : '/panel/inicio'} replace />;
}
