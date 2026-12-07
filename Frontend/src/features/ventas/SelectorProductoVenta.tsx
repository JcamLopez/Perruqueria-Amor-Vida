import { Package, Plus } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MiniaturaCatalogo } from '../../components/MiniaturaCatalogo';
import { Button } from '../../components/ui/Button';
import { useDebounce } from '../../hooks/useDebounce';
import { useBusquedaProductosVenta } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';
import type { ProductoParaVenta } from '../../types/ventas.types';
import { formatearCOP } from '../../utils/moneda';
import { BadgesStock, BadgesVencimiento } from '../inventario/BadgesProducto';

interface SelectorProductoVentaProps {
  agregados: number[];
  onAgregar: (producto: ProductoParaVenta) => void;
}

export function SelectorProductoVenta({ agregados, onAgregar }: SelectorProductoVentaProps) {
  const [busqueda, setBusqueda] = useState('');
  const diferida = useDebounce(busqueda.trim(), 250);
  const consulta = useBusquedaProductosVenta(diferida);
  const productos = consulta.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <CampoBusqueda
        etiqueta="Buscar productos"
        placeholder="Buscar producto o categoría"
        valor={busqueda}
        onCambiar={setBusqueda}
      />
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={productos.length === 0}
        textoCargando="Cargando productos"
        mensajeVacio="No hay productos activos que coincidan."
        onReintentar={() => void consulta.refetch()}
      >
        <ul className="max-h-80 divide-y divide-borde overflow-y-auto rounded-control border border-borde">
          {productos.map((producto) => {
            const agregado = agregados.includes(producto.id);
            const bloqueado = producto.stockActual === 0 || producto.alertas.vencido;
            return (
              <li key={producto.id} className="flex items-center gap-3 px-3 py-2.5">
                <MiniaturaCatalogo
                  nombre={producto.nombre}
                  imagenUrl={producto.imagenUrl}
                  icono={Package}
                  elemento="producto"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold text-texto">{producto.nombre}</span>
                  <span className="text-sm text-texto-suave tabular-nums">
                    {formatearCOP(producto.precioVenta)} · Stock: {producto.stockActual}
                  </span>
                  <span className="flex flex-wrap gap-1.5 empty:hidden">
                    <BadgesStock producto={producto} />
                    <BadgesVencimiento producto={producto} />
                  </span>
                </div>
                <Button
                  tamano="sm"
                  variante="secundario"
                  disabled={bloqueado || agregado}
                  aria-label={`Agregar ${producto.nombre}`}
                  icono={<Plus aria-hidden className="size-4" />}
                  onClick={() => onAgregar(producto)}
                >
                  {agregado ? 'Agregado' : 'Agregar'}
                </Button>
              </li>
            );
          })}
        </ul>
      </EstadoConsulta>
    </div>
  );
}
