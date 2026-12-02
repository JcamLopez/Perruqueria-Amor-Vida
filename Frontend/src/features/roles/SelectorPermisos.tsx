import { Checkbox } from '../../components/ui/Checkbox';
import type { GrupoPermisos } from '../../types/roles.types';
import { cn } from '../../utils/cn';

interface SelectorPermisosProps {
  grupos: GrupoPermisos[];
  seleccionados: number[];
  onCambiar: (ids: number[]) => void;
  deshabilitado?: boolean;
}

// Casillas de permisos agrupadas por módulo, con "seleccionar todo" por grupo.
export function SelectorPermisos({ grupos, seleccionados, onCambiar, deshabilitado = false }: SelectorPermisosProps) {
  const conjunto = new Set(seleccionados);

  function alternar(id: number) {
    const siguiente = new Set(conjunto);
    if (siguiente.has(id)) siguiente.delete(id);
    else siguiente.add(id);
    onCambiar([...siguiente]);
  }

  function alternarGrupo(grupo: GrupoPermisos, marcar: boolean) {
    const siguiente = new Set(conjunto);
    for (const permiso of grupo.permisos) {
      if (marcar) siguiente.add(permiso.id);
      else siguiente.delete(permiso.id);
    }
    onCambiar([...siguiente]);
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {grupos.map((grupo) => {
        const marcados = grupo.permisos.filter((permiso) => conjunto.has(permiso.id)).length;
        const todos = marcados === grupo.permisos.length;
        const algunos = marcados > 0 && !todos;
        return (
          <fieldset
            key={grupo.modulo}
            disabled={deshabilitado}
            className={cn(
              'rounded-control border p-3 transition-colors',
              marcados > 0 ? 'border-marca-100 bg-marca-50/40' : 'border-borde',
            )}
          >
            <legend className="sr-only">{grupo.modulo}</legend>
            {grupo.permisos.length > 1 ? (
              <Checkbox
                etiqueta={<span className="font-semibold">{grupo.modulo}</span>}
                checked={todos}
                indeterminado={algunos}
                disabled={deshabilitado}
                onChange={() => alternarGrupo(grupo, !todos)}
              />
            ) : (
              <p className="py-1.5 text-sm font-semibold text-texto">{grupo.modulo}</p>
            )}
            <div className={cn('flex flex-col', grupo.permisos.length > 1 && 'mt-1 border-t border-borde pt-1 pl-1')}>
              {grupo.permisos.map((permiso) => (
                <Checkbox
                  key={permiso.id}
                  etiqueta={permiso.descripcion}
                  checked={conjunto.has(permiso.id)}
                  disabled={deshabilitado}
                  onChange={() => alternar(permiso.id)}
                />
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
