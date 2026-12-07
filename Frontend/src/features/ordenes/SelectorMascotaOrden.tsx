import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { useDebounce } from '../../hooks/useDebounce';
import { useBusquedaMascotasOrden } from '../../hooks/useOrdenes';
import type { MascotaParaOrden } from '../../types/ordenes.types';
import { BadgeBravo } from '../mascotas/BadgesMascota';

interface SelectorMascotaOrdenProps {
  seleccion: MascotaParaOrden | null;
  onSeleccionar: (mascota: MascotaParaOrden | null) => void;
  error?: string;
  deshabilitado?: boolean;
}

export function SelectorMascotaOrden({ seleccion, onSeleccionar, error, deshabilitado }: SelectorMascotaOrdenProps) {
  const [busqueda, setBusqueda] = useState('');
  const diferida = useDebounce(busqueda.trim(), 250);
  const consulta = useBusquedaMascotasOrden(diferida);
  // No se muestran resultados viejos mientras llega la consulta nueva.
  const vigentes = busqueda.trim() === diferida && !consulta.isPlaceholderData;

  return (
    <Combobox<MascotaParaOrden>
      etiqueta="Mascota"
      placeholder="Busca por mascota, propietario o documento"
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      opciones={vigentes ? (consulta.data ?? []) : []}
      cargando={!vigentes || consulta.isFetching}
      obtenerClave={(mascota) => mascota.id}
      obtenerTexto={(mascota) => `${mascota.nombre} · ${mascota.propietario.nombreCompleto}`}
      renderOpcion={(mascota) => (
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-2 font-medium">
            {mascota.nombre}
            {mascota.esBravo && <BadgeBravo />}
          </span>
          <span className="text-xs text-texto-suave">
            {mascota.propietario.nombreCompleto} · Documento {mascota.propietario.documento}
          </span>
        </span>
      )}
      mensajeVacio={
        consulta.isError
          ? 'No se pudieron cargar las mascotas'
          : diferida
            ? `Ninguna mascota activa coincide con «${diferida}»`
            : 'No hay mascotas activas'
      }
      seleccion={seleccion}
      onSeleccionar={onSeleccionar}
      permitirLimpiar
      error={error}
      deshabilitado={deshabilitado}
    />
  );
}
