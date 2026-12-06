import { NavLink } from 'react-router-dom';
import { PERMISOS } from '../../config/permisos';
import { useAlgunPermiso, usePermiso } from '../../hooks/usePermiso';
import { cn } from '../../utils/cn';

// Pestañas de la sección Fidelización; cada una aparece según los permisos.
export function PestanasFidelizacion() {
  const gestiona = usePermiso(PERMISOS.fidelizacionGestionar);
  const consulta = useAlgunPermiso([PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]);
  const pestanas = [
    ...(gestiona ? [{ ruta: '/panel/fidelizacion', etiqueta: 'Campañas' }] : []),
    ...(consulta
      ? [
          { ruta: '/panel/fidelizacion/progreso', etiqueta: 'Progreso' },
          { ruta: '/panel/fidelizacion/entregas', etiqueta: 'Entregas' },
        ]
      : []),
  ];
  if (pestanas.length < 2) return null;

  return (
    <nav aria-label="Secciones de fidelización" className="mb-4 flex gap-1 border-b border-borde">
      {pestanas.map((pestana) => (
        <NavLink
          key={pestana.ruta}
          to={pestana.ruta}
          end
          className={({ isActive }) =>
            cn(
              '-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap sm:px-4',
              isActive ? 'border-marca-700 text-marca-700' : 'border-transparent text-texto-suave hover:text-marca-700',
            )
          }
        >
          {pestana.etiqueta}
        </NavLink>
      ))}
    </nav>
  );
}
