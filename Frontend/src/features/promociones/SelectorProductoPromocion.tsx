import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { useDebounce } from '../../hooks/useDebounce';
import { useProductos } from '../../hooks/useProductos';
import { extraerMensajeError } from '../../services/api';
import type { ItemPromocion } from '../../types/promociones.types';
import { formatearCOP } from '../../utils/moneda';

interface SelectorProductoPromocionProps {
  seleccionId: number | null;
  // Producto que la promoción ya tenía guardado (puede estar inactivo).
  itemGuardado: ItemPromocion | null;
  onSeleccionar: (item: ItemPromocion | null) => void;
  error?: string;
  deshabilitado?: boolean;
}

// El inventario puede ser grande: la búsqueda se hace en el servidor, solo entre productos activos.
export function SelectorProductoPromocion({
  seleccionId,
  itemGuardado,
  onSeleccionar,
  error,
  deshabilitado,
}: SelectorProductoPromocionProps) {
  const [busqueda, setBusqueda] = useState('');
  const [elegido, setElegido] = useState<ItemPromocion | null>(null);
  const diferida = useDebounce(busqueda.trim(), 250);
  const consulta = useProductos({ busqueda: diferida || undefined, activo: true, pagina: 1, porPagina: 20 });
  // No se muestran resultados viejos mientras llega la consulta nueva.
  const vigentes = busqueda.trim() === diferida && !consulta.isPlaceholderData;
  const opciones: ItemPromocion[] = vigentes
    ? (consulta.data?.datos ?? []).map((p) => ({ id: p.id, nombre: p.nombre, activo: p.activo, precio: p.precioVenta }))
    : [];
  const seleccion = [elegido, itemGuardado, ...opciones].find((item) => item?.id === seleccionId) ?? null;

  return (
    <Combobox<ItemPromocion>
      etiqueta="Producto"
      placeholder="Busca entre los productos activos"
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      opciones={opciones}
      cargando={!vigentes || consulta.isFetching}
      obtenerClave={(item) => item.id}
      obtenerTexto={(item) => `${item.nombre} · ${formatearCOP(item.precio)}${item.activo ? '' : ' (inactivo)'}`}
      renderOpcion={(item) => (
        <span className="flex flex-col">
          <span className="font-medium">{item.nombre}</span>
          <span className="text-xs text-texto-suave tabular-nums">{formatearCOP(item.precio)}</span>
        </span>
      )}
      mensajeVacio={consulta.isError ? extraerMensajeError(consulta.error) : 'No hay productos activos que coincidan'}
      seleccion={seleccion}
      onSeleccionar={(item) => {
        setElegido(item);
        onSeleccionar(item);
      }}
      error={error}
      deshabilitado={deshabilitado}
    />
  );
}
