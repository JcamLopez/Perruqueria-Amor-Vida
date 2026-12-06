import { LogOut, Menu } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Logo } from '../../components/ui/Logo';
import { useAuth } from '../../hooks/useAuth';
import { Avatar } from './TarjetaUsuario';

interface BarraSuperiorProps {
  onAbrirMenu: () => void;
  onCerrarSesion: () => void;
  cerrandoSesion: boolean;
}

export function BarraSuperior({ onAbrirMenu, onCerrarSesion, cerrandoSesion }: BarraSuperiorProps) {
  const { usuario } = useAuth();
  if (!usuario) return null;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-borde bg-superficie/95 px-3 backdrop-blur sm:px-5 lg:justify-end lg:px-8 print:hidden">
      <button
        type="button"
        onClick={onAbrirMenu}
        aria-label="Abrir menú"
        className="flex size-10 items-center justify-center rounded-control text-texto hover:bg-marca-50 hover:text-marca-700 lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
      </button>

      <div className="flex-1 lg:hidden">
        <Logo className="w-28" />
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden min-w-0 flex-col items-end sm:flex">
          <span className="max-w-[16rem] truncate text-sm font-semibold text-texto">{usuario.nombreCompleto}</span>
          <span className="max-w-[16rem] truncate text-xs text-texto-suave">{usuario.rol.nombre}</span>
        </div>
        <Avatar nombre={usuario.nombreCompleto} />
        <Button
          variante="secundario"
          tamano="sm"
          onClick={onCerrarSesion}
          cargando={cerrandoSesion}
          icono={<LogOut aria-hidden className="size-4" />}
          className="hidden lg:inline-flex"
        >
          Cerrar sesión
        </Button>
      </div>
    </header>
  );
}
