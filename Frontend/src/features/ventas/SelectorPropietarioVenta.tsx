import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { useDebounce } from '../../hooks/useDebounce';
import { useBusquedaPropietariosVenta } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';
import type { PropietarioParaVenta } from '../../types/ventas.types';

interface SelectorPropietarioVentaProps {
  seleccion: PropietarioParaVenta | null;
  onSeleccionar: (propietario: PropietarioParaVenta | null) => void;
  error?: string;
  deshabilitado?: boolean;
}

function textoPendientes(cantidad: number): string {
  if (cantidad === 0) return 'sin órdenes por cobrar';
  return cantidad === 1 ? '1 orden por cobrar' : `${cantidad} órdenes por cobrar`;
}

export function SelectorPropietarioVenta({ seleccion, onSeleccionar, error, deshabilitado }: SelectorPropietarioVentaProps) {
  const [busqueda, setBusqueda] = useState('');
  const diferida = useDebounce(busqueda.trim(), 250);
  const consulta = useBusquedaPropietariosVenta(diferida);
  // No se muestran resultados viejos mientras llega la consulta nueva.
  const vigentes = busqueda.trim() === diferida && !consulta.isPlaceholderData;

  return (
    <Combobox<PropietarioParaVenta>
      etiqueta="Propietario"
      placeholder="Busca por documento o nombre"
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      opciones={vigentes ? (consulta.data ?? []) : []}
      cargando={!vigentes || consulta.isFetching}
      obtenerClave={(propietario) => propietario.id}
      obtenerTexto={(propietario) => `${propietario.nombreCompleto} · ${propietario.documento}`}
      renderOpcion={(propietario) => (
        <span className="flex flex-col">
          <span className="font-medium">
            {propietario.nombreCompleto}
            {!propietario.activo && ' (inactivo)'}
          </span>
          <span className="text-xs text-texto-suave tabular-nums">
            Documento {propietario.documento} · {textoPendientes(propietario.ordenesPorCobrar)}
          </span>
        </span>
      )}
      mensajeVacio={consulta.isError ? extraerMensajeError(consulta.error) : 'No hay propietarios que coincidan'}
      seleccion={seleccion}
      onSeleccionar={onSeleccionar}
      permitirLimpiar
      error={error}
      deshabilitado={deshabilitado}
    />
  );
}
