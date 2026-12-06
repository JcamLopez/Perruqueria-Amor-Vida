import { NavLink } from 'react-router-dom';
import { PERMISOS } from '../../config/permisos';
import { useAlgunPermiso, usePermiso } from '../../hooks/usePermiso';
import { cn } from '../../utils/cn';

// Pestañas de la sección Productos; cada una aparece según los permisos.
export function PestanasInventario() {
  const veProductos = useAlgunPermiso([PERMISOS.productosVer, PERMISOS.productosGestionar]);
  const gestionaCategorias = usePermiso(PERMISOS.categoriasGestionar);
  if (!veProductos || !gestionaCategorias) return null;

  return (
    <nav aria-label="Secciones de inventario" className="mb-4 flex gap-1 border-b border-borde">
      {[
        { ruta: '/panel/productos', etiqueta: 'Productos' },
        { ruta: '/panel/productos/categorias', etiqueta: 'Categorías' },
      ].map((pestana) => (
        <NavLink
          key={pestana.ruta}
          to={pestana.ruta}
          end
          className={({ isActive }) =>
            cn(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold',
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
