import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { PERMISOS } from '../../config/permisos';
import { CambiarEstadoProductoDialog } from '../../features/inventario/DialogosEstado';
import { PestanasInventario } from '../../features/inventario/PestanasInventario';
import { ProductoFormModal } from '../../features/inventario/ProductoFormModal';
import { ProductosTabla } from '../../features/inventario/ProductosTabla';
import { useTodasLasCategorias } from '../../hooks/useCategorias';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { useAlgunPermiso, usePermiso } from '../../hooks/usePermiso';
import { useProductos } from '../../hooks/useProductos';
import { extraerMensajeError } from '../../services/api';
import type { FiltroAlerta, OrdenProductos, Producto } from '../../types/inventario.types';

const POR_PAGINA = 20;

const OPCIONES_ALERTA: Array<{ valor: FiltroAlerta; etiqueta: string }> = [
  { valor: 'sinStock', etiqueta: 'Sin stock' },
  { valor: 'stockBajo', etiqueta: 'Stock bajo' },
  { valor: 'proximosAVencer', etiqueta: 'Próximos a vencer' },
  { valor: 'vencidos', etiqueta: 'Vencidos' },
];

const OPCIONES_ORDEN = [
  { valor: 'nombre-asc', etiqueta: 'Nombre (A–Z)', orden: 'nombre', direccion: 'asc' },
  { valor: 'precio-asc', etiqueta: 'Precio más bajo', orden: 'precio', direccion: 'asc' },
  { valor: 'precio-desc', etiqueta: 'Precio más alto', orden: 'precio', direccion: 'desc' },
  { valor: 'stock-asc', etiqueta: 'Menos existencias', orden: 'stock', direccion: 'asc' },
  { valor: 'vencimiento-asc', etiqueta: 'Vence primero', orden: 'vencimiento', direccion: 'asc' },
] satisfies Array<{ valor: string; etiqueta: string; orden: OrdenProductos; direccion: 'asc' | 'desc' }>;

const OPCIONES_ESTADO = [
  { valor: 'true', etiqueta: 'Activos' },
  { valor: 'false', etiqueta: 'Inactivos' },
];

const OPCIONES_VISIBILIDAD = [
  { valor: 'true', etiqueta: 'Públicos' },
  { valor: 'false', etiqueta: 'Privados' },
];

function ContenidoProductos() {
  const puedeGestionar = usePermiso(PERMISOS.productosGestionar);
  const url = useParametrosUrl();
  const q = url.texto('q');
  const categoriaId = url.entero('categoria');
  const alerta = OPCIONES_ALERTA.find((opcion) => opcion.valor === url.texto('alerta'))?.valor;
  const activo = puedeGestionar ? url.booleano('activo') : undefined;
  const visiblePublico = puedeGestionar ? url.booleano('publico') : undefined;
  const orden = OPCIONES_ORDEN.find((opcion) => opcion.valor === url.texto('orden')) ?? OPCIONES_ORDEN[0]!;
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);
  const categorias = useTodasLasCategorias();

  const productos = useProductos({
    busqueda: q || undefined,
    categoriaId,
    activo,
    visiblePublico,
    ...(alerta ? { [alerta]: true } : {}),
    orden: orden.orden,
    direccion: orden.direccion,
    pagina,
    porPagina: POR_PAGINA,
  });

  const [formulario, setFormulario] = useState<{ producto: Producto | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Producto | null>(null);

  const hayFiltros =
    q !== '' || categoriaId !== undefined || !!alerta || activo !== undefined || visiblePublico !== undefined;
  const datos = productos.data;

  return (
    <>
      <EncabezadoPagina
        titulo="Productos"
        descripcion={
          puedeGestionar
            ? 'Precios, existencias y vencimientos. Desactiva un producto en lugar de borrarlo.'
            : 'Consulta rápida de precios y disponibilidad.'
        }
        accion={
          puedeGestionar ? (
            <Button
              icono={<Plus aria-hidden className="size-4" />}
              onClick={() => setFormulario({ producto: null })}
              className="w-full sm:w-auto"
            >
              Nuevo producto
            </Button>
          ) : undefined
        }
      />
      <PestanasInventario />

      <div className="mb-4 flex flex-col gap-3">
        <CampoBusqueda
          etiqueta="Buscar productos"
          placeholder="Buscar por nombre, descripción o categoría"
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            etiqueta="Categoría"
            placeholder="Todas las categorías"
            opciones={(categorias.data ?? []).map((c) => ({
              valor: c.id,
              etiqueta: c.activo ? c.nombre : `${c.nombre} (inactiva)`,
            }))}
            value={categoriaId ?? ''}
            onChange={(evento) => url.actualizar({ categoria: evento.target.value })}
          />
          <Select
            etiqueta="Alertas"
            placeholder="Todos los productos"
            opciones={OPCIONES_ALERTA}
            value={alerta ?? ''}
            onChange={(evento) => url.actualizar({ alerta: evento.target.value })}
          />
          <Select
            etiqueta="Ordenar por"
            opciones={OPCIONES_ORDEN}
            value={orden.valor}
            onChange={(evento) =>
              url.actualizar({ orden: evento.target.value === 'nombre-asc' ? undefined : evento.target.value })
            }
          />
          {puedeGestionar && (
            <>
              <Select
                etiqueta="Estado"
                placeholder="Todos los estados"
                opciones={OPCIONES_ESTADO}
                value={activo === undefined ? '' : String(activo)}
                onChange={(evento) => url.actualizar({ activo: evento.target.value })}
              />
              <Select
                etiqueta="Página pública"
                placeholder="Cualquier visibilidad"
                opciones={OPCIONES_VISIBILIDAD}
                value={visiblePublico === undefined ? '' : String(visiblePublico)}
                onChange={(evento) => url.actualizar({ publico: evento.target.value })}
              />
            </>
          )}
        </div>
      </div>

      <EstadoConsulta
        cargando={productos.isPending}
        error={productos.isError ? extraerMensajeError(productos.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando productos"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>{q ? `Ningún producto coincide con «${q}».` : 'No hay productos con estos filtros.'}</p>
              <Button
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  setBusqueda('');
                  url.actualizar({
                    q: undefined,
                    categoria: undefined,
                    alerta: undefined,
                    activo: undefined,
                    publico: undefined,
                  });
                }}
              >
                Quitar filtros
              </Button>
            </div>
          ) : puedeGestionar ? (
            'Aún no hay productos. Crea el primero para empezar el inventario.'
          ) : (
            'Aún no hay productos disponibles.'
          )
        }
        onReintentar={() => void productos.refetch()}
      >
        {datos && (
          <>
            <ProductosTabla
              productos={datos.datos}
              onEditar={puedeGestionar ? (producto) => setFormulario({ producto }) : undefined}
              onCambiarEstado={puedeGestionar ? setCambiandoEstado : undefined}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={productos.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'producto', plural: 'productos' }}
            />
          </>
        )}
      </EstadoConsulta>

      {puedeGestionar && (
        <>
          <ProductoFormModal
            abierto={formulario !== null}
            producto={formulario?.producto ?? null}
            onCerrar={() => setFormulario(null)}
          />
          <CambiarEstadoProductoDialog
            producto={cambiandoEstado}
            onCerrar={() => setCambiandoEstado(null)}
            onEditar={(producto) => setFormulario({ producto })}
          />
        </>
      )}
    </>
  );
}

export function ProductosPage() {
  const veProductos = useAlgunPermiso([PERMISOS.productosVer, PERMISOS.productosGestionar]);
  // Quien solo gestiona categorías entra directo a su pestaña.
  if (!veProductos) return <Navigate to="/panel/productos/categorias" replace />;

  return (
    <>
      <MetaPrivada titulo="Productos" />
      <ContenidoProductos />
    </>
  );
}
