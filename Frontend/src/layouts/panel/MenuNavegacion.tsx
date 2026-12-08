import { NavLink } from 'react-router-dom';
import { filtrarNavegacion } from '../../config/navegacion';
import { useAuth } from '../../hooks/useAuth';
import { useResumenCitas } from '../../hooks/useCitas';
import { cn } from '../../utils/cn';

interface MenuNavegacionProps {
  onNavegar?: () => void;
}

// Solo muestra los módulos para los que el rol tiene permiso; los de fases futuras van deshabilitados.
export function MenuNavegacion({ onNavegar }: MenuNavegacionProps) {
  const { tienePermiso } = useAuth();
  const { disponibles, proximos } = filtrarNavegacion(tienePermiso);
  const pendientes = useResumenCitas().data?.pendientes ?? 0;

  return (
    <nav aria-label="Módulos del panel" className="flex flex-col gap-6">
      <ul className="flex flex-col gap-1">
        {disponibles.map((item) => (
          <li key={item.ruta}>
            <NavLink
              to={item.ruta}
              end={item.ruta === '/panel'}
              onClick={onNavegar}
              className={({ isActive }) =>
                cn(
                  'flex h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-marca-700 text-white'
                    : 'text-texto hover:bg-marca-50 hover:text-marca-700',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icono aria-hidden className="size-[1.125rem] shrink-0" />
                  <span className="flex-1">{item.etiqueta}</span>
                  {item.insignia === 'citasPendientes' && pendientes > 0 && (
                    <span
                      className={cn(
                        'min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums',
                        isActive ? 'bg-white text-marca-700' : 'bg-acento-500 text-white',
                      )}
                    >
                      <span className="sr-only">, </span>
                      {pendientes > 99 ? '99+' : pendientes}
                      <span className="sr-only"> pendientes</span>
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      {proximos.length > 0 && (
        <div className="flex flex-col gap-2">
          <p id="titulo-proximos" className="px-3 text-xs font-semibold text-texto-suave">
            Próximamente
          </p>
          <ul aria-labelledby="titulo-proximos" className="flex flex-col gap-0.5">
            {proximos.map((item) => (
              <li
                key={item.ruta}
                aria-disabled="true"
                className="flex h-10 items-center gap-3 rounded-control px-3 text-sm text-texto-suave/80"
              >
                <item.icono aria-hidden className="size-[1.125rem] shrink-0 opacity-60" />
                <span className="flex-1 truncate">{item.etiqueta}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}
