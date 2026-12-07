import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { CategoriaFormModal } from '../../features/inventario/CategoriaFormModal';
import { CategoriasTabla } from '../../features/inventario/CategoriasTabla';
import { CambiarEstadoCategoriaDialog } from '../../features/inventario/DialogosEstado';
import { PestanasInventario } from '../../features/inventario/PestanasInventario';
import { useCategorias } from '../../hooks/useCategorias';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { extraerMensajeError } from '../../services/api';
import type { Categoria } from '../../types/inventario.types';

const POR_PAGINA = 20;

const OPCIONES_ESTADO = [
  { valor: 'true', etiqueta: 'Activas' },
  { valor: 'false', etiqueta: 'Inactivas' },
];

export function CategoriasPage() {
  const url = useParametrosUrl();
  const q = url.texto('q');
  const activo = url.booleano('activo');
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);
  const categorias = useCategorias({ busqueda: q || undefined, activo, conConteo: true, pagina, porPagina: POR_PAGINA });
  const [formulario, setFormulario] = useState<{ categoria: Categoria | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Categoria | null>(null);
  const datos = categorias.data;

  return (
    <>
      <MetaPrivada titulo="Categorías de productos" />
      <EncabezadoPagina
        titulo="Categorías"
        descripcion="Organiza los productos. Desactiva una categoría en lugar de borrarla."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setFormulario({ categoria: null })}
            className="w-full sm:w-auto"
          >
            Nueva categoría
          </Button>
        }
      />
      <PestanasInventario />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_14rem] sm:items-end">
        <CampoBusqueda etiqueta="Buscar categorías" placeholder="Buscar categoría" valor={busqueda} onCambiar={setBusqueda} />
        <Select
          etiqueta="Estado"
          placeholder="Todas"
          opciones={OPCIONES_ESTADO}
          value={activo === undefined ? '' : String(activo)}
          onChange={(evento) => url.actualizar({ activo: evento.target.value })}
        />
      </div>

      <EstadoConsulta
        cargando={categorias.isPending}
        error={categorias.isError ? extraerMensajeError(categorias.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando categorías"
        mensajeVacio={q || activo !== undefined ? 'No hay categorías con estos filtros.' : 'Aún no hay categorías.'}
        onReintentar={() => void categorias.refetch()}
      >
        {datos && (
          <>
            <CategoriasTabla
              categorias={datos.datos}
              onEditar={(categoria) => setFormulario({ categoria })}
              onCambiarEstado={setCambiandoEstado}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={categorias.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'categoría', plural: 'categorías' }}
            />
          </>
        )}
      </EstadoConsulta>

      <CategoriaFormModal
        abierto={formulario !== null}
        categoria={formulario?.categoria ?? null}
        onCerrar={() => setFormulario(null)}
      />
      <CambiarEstadoCategoriaDialog categoria={cambiandoEstado} onCerrar={() => setCambiandoEstado(null)} />
    </>
  );
}
