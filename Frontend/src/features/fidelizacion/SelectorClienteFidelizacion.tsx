import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { useDebounce } from '../../hooks/useDebounce';
import { useBusquedaPropietariosFidelizacion } from '../../hooks/useFidelizacion';
import { extraerMensajeError } from '../../services/api';
import type { PropietarioFidelizacion } from '../../types/fidelizacion.types';

interface SelectorClienteFidelizacionProps {
  seleccion: PropietarioFidelizacion | null;
  onSeleccionar: (propietario: PropietarioFidelizacion | null) => void;
}

export function SelectorClienteFidelizacion({ seleccion, onSeleccionar }: SelectorClienteFidelizacionProps) {
  const [busqueda, setBusqueda] = useState('');
  const diferida = useDebounce(busqueda.trim(), 250);
  const consulta = useBusquedaPropietariosFidelizacion(diferida);
  // No se muestran resultados viejos mientras llega la consulta nueva.
  const vigentes = busqueda.trim() === diferida && !consulta.isPlaceholderData;

  return (
    <Combobox<PropietarioFidelizacion>
      etiqueta="Cliente"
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
          <span className="text-xs text-texto-suave tabular-nums">Documento {propietario.documento}</span>
        </span>
      )}
      mensajeVacio={consulta.isError ? extraerMensajeError(consulta.error) : 'No hay clientes que coincidan'}
      seleccion={seleccion}
      onSeleccionar={onSeleccionar}
      permitirLimpiar
    />
  );
}
