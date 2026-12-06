import { X } from 'lucide-react';
import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Logo } from '../../components/ui/Logo';
import { useFocoAtrapado } from '../../components/ui/Modal';
import { MenuNavegacion } from './MenuNavegacion';
import { TarjetaUsuario } from './TarjetaUsuario';

function CabeceraMarca() {
  return (
    <div className="flex flex-col gap-4 px-2">
      <Logo className="max-w-[11.5rem]" />
      <div aria-hidden className="costura w-full" />
    </div>
  );
}

// Barra lateral fija en escritorio (≥1024 px).
export function SidebarEscritorio() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 border-r border-borde bg-superficie px-3 py-5 lg:flex print:hidden">
      <CabeceraMarca />
      <div className="flex-1 overflow-y-auto">
        <MenuNavegacion />
      </div>
    </aside>
  );
}

interface CajonMovilProps {
  abierto: boolean;
  onCerrar: () => void;
  onCerrarSesion: () => void;
  cerrandoSesion: boolean;
}

// Cajón desplegable para móvil y tablet (<1024 px).
export function CajonMovil({ abierto, onCerrar, onCerrarSesion, cerrandoSesion }: CajonMovilProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  useFocoAtrapado(abierto, contenedor, onCerrar);

  if (!abierto) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden">
      <div aria-hidden className="absolute inset-0 bg-texto/40 backdrop-blur-[2px]" onClick={onCerrar} />
      <div
        ref={contenedor}
        role="dialog"
        aria-modal="true"
        aria-label="Menú del panel"
        tabIndex={-1}
        className="relative flex h-dvh w-[min(20rem,86vw)] flex-col gap-5 bg-superficie px-3 py-4 animate-entrada-drawer focus:outline-none"
      >
        <div className="flex items-start justify-between gap-2">
          <CabeceraMarca />
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="flex size-10 shrink-0 items-center justify-center rounded-control text-texto-suave hover:bg-marca-50 hover:text-marca-700"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <MenuNavegacion onNavegar={onCerrar} />
        </div>
        <TarjetaUsuario onCerrarSesion={onCerrarSesion} cerrando={cerrandoSesion} />
      </div>
    </div>,
    document.body,
  );
}
