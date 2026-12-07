import { Suspense, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Spinner } from '../components/ui/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extraerMensajeError } from '../services/api';
import { BarraSuperior } from './panel/BarraSuperior';
import { CajonMovil, SidebarEscritorio } from './panel/Sidebar';

export function PanelLayout() {
  const { logout } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  async function cerrarSesion() {
    setCerrandoSesion(true);
    toast.limpiar();
    try {
      await logout();
      navegar('/login', { replace: true });
    } catch (error: unknown) {
      // La sesión local ya se limpió; solo avisamos si la API no respondió.
      toast.error(extraerMensajeError(error));
      navegar('/login', { replace: true });
    } finally {
      setCerrandoSesion(false);
    }
  }

  return (
    <div className="min-h-dvh bg-fondo">
      <SidebarEscritorio />
      <CajonMovil
        abierto={menuAbierto}
        onCerrar={() => setMenuAbierto(false)}
        onCerrarSesion={cerrarSesion}
        cerrandoSesion={cerrandoSesion}
      />
      <div className="flex min-h-dvh flex-col lg:pl-64 print:min-h-0 print:pl-0">
        <BarraSuperior
          onAbrirMenu={() => setMenuAbierto(true)}
          onCerrarSesion={cerrarSesion}
          cerrandoSesion={cerrandoSesion}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Las páginas se cargan bajo demanda: el menú permanece visible mientras llegan. */}
          <Suspense fallback={<Spinner etiqueta="Cargando" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
