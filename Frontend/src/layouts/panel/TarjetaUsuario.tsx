import { LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';

export function obtenerIniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  const primera = partes[0]?.[0] ?? '';
  const segunda = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
  return `${primera}${segunda}`.toUpperCase();
}

export function Avatar({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-acento-50 font-marca text-xs font-bold text-marca-700 ring-1 ring-acento-200',
        className,
      )}
    >
      {obtenerIniciales(nombre)}
    </span>
  );
}

interface TarjetaUsuarioProps {
  onCerrarSesion: () => void;
  cerrando: boolean;
}

// Bloque de usuario para el cajón móvil: nombre, rol y cierre de sesión.
export function TarjetaUsuario({ onCerrarSesion, cerrando }: TarjetaUsuarioProps) {
  const { usuario } = useAuth();
  if (!usuario) return null;

  return (
    <div className="flex items-center gap-3 rounded-tarjeta border border-borde bg-fondo p-3">
      <Avatar nombre={usuario.nombreCompleto} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-texto">{usuario.nombreCompleto}</p>
        <p className="truncate text-xs text-texto-suave">{usuario.rol.nombre}</p>
      </div>
      <button
        type="button"
        onClick={onCerrarSesion}
        disabled={cerrando}
        className="flex size-10 items-center justify-center rounded-control text-texto-suave hover:bg-marca-50 hover:text-marca-700 disabled:opacity-50"
        aria-label="Cerrar sesión"
      >
        <LogOut aria-hidden className="size-[1.125rem]" />
      </button>
    </div>
  );
}
