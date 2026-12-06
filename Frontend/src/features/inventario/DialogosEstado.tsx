import { Alert } from '../../components/ui/Alert';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useCambiarEstadoCategoria } from '../../hooks/useCategorias';
import { useCambiarEstadoProducto } from '../../hooks/useProductos';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Categoria, Producto } from '../../types/inventario.types';

interface DialogoProductoProps {
  producto: Producto | null;
  onCerrar: () => void;
  onEditar: (producto: Producto) => void;
}

export function CambiarEstadoProductoDialog({ producto, onCerrar, onEditar }: DialogoProductoProps) {
  const toast = useToast();
  const cambiar = useCambiarEstadoProducto();
  if (!producto) return null;
  const activar = !producto.activo;
  // No se puede reactivar dentro de una categoría inactiva: se ofrece editar el producto.
  const bloqueado = activar && !producto.categoria.activo;

  async function confirmar(actual: Producto) {
    if (bloqueado) {
      onCerrar();
      onEditar(actual);
      return;
    }
    try {
      await cambiar.mutateAsync({ id: actual.id, activo: activar });
      toast.exito(activar ? 'Producto activado' : 'Producto desactivado');
      onCerrar();
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <ConfirmDialog
      abierto
      titulo={`¿${activar ? 'Activar' : 'Desactivar'} «${producto.nombre}»?`}
      textoConfirmar={bloqueado ? 'Editar producto' : activar ? 'Activar producto' : 'Desactivar producto'}
      variante={activar ? 'primario' : 'peligro'}
      cargando={cambiar.isPending}
      onConfirmar={() => void confirmar(producto)}
      onCancelar={onCerrar}
    >
      {bloqueado ? (
        <Alert tono="info">
          La categoría «{producto.categoria.nombre}» está inactiva. Reactívala o cambia la categoría del producto.
        </Alert>
      ) : activar ? (
        <p>Volverá a aparecer en la consulta de productos.</p>
      ) : (
        <p>Dejará de aparecer en la consulta de productos y en la página pública. No se elimina.</p>
      )}
    </ConfirmDialog>
  );
}

export function CambiarEstadoCategoriaDialog({
  categoria,
  onCerrar,
}: {
  categoria: Categoria | null;
  onCerrar: () => void;
}) {
  const toast = useToast();
  const cambiar = useCambiarEstadoCategoria();
  if (!categoria) return null;
  const activar = !categoria.activo;
  const total = categoria.totalProductos ?? 0;

  async function confirmar(id: number) {
    try {
      await cambiar.mutateAsync({ id, activo: activar });
      toast.exito(activar ? 'Categoría activada' : 'Categoría desactivada');
      onCerrar();
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <ConfirmDialog
      abierto
      titulo={`¿${activar ? 'Activar' : 'Desactivar'} «${categoria.nombre}»?`}
      textoConfirmar={activar ? 'Activar categoría' : 'Desactivar categoría'}
      variante={activar ? 'primario' : 'peligro'}
      cargando={cambiar.isPending}
      onConfirmar={() => void confirmar(categoria.id)}
      onCancelar={onCerrar}
    >
      {activar ? (
        <p>Se podrán asignar productos a esta categoría.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p>No se podrán asignar productos nuevos a esta categoría. No se elimina.</p>
          {total > 0 && (
            <Alert tono="info">
              Tiene {total === 1 ? '1 producto' : `${total} productos`}. Se conservan como están, pero los inactivos no
              se podrán reactivar mientras la categoría siga inactiva.
            </Alert>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}
