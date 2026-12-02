import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { useDebounce } from '../../hooks/useDebounce';
import { usePropietarios } from '../../hooks/usePropietarios';
import type { PropietarioDeMascota } from '../../types/mascotas.types';

interface SelectorPropietarioProps {
  etiqueta?: string;
  ocultarEtiqueta?: boolean;
  seleccion: PropietarioDeMascota | null;
  onSeleccionar: (propietario: PropietarioDeMascota | null) => void;
  // true: solo propietarios activos (al asignar una mascota). false: todos (al filtrar).
  soloActivos: boolean;
  permitirLimpiar?: boolean;
  placeholder?: string;
  error?: string;
  ayuda?: string;
}

// Selector buscable de propietario: consulta GET /api/propietarios con debounce mientras se escribe.
export function SelectorPropietario({
  etiqueta = 'Propietario',
  ocultarEtiqueta,
  seleccion,
  onSeleccionar,
  soloActivos,
  permitirLimpiar,
  placeholder = 'Busca por nombre o documento',
  error,
  ayuda,
}: SelectorPropietarioProps) {
  const [busqueda, setBusqueda] = useState('');
  const busquedaDiferida = useDebounce(busqueda.trim(), 250);
  const consulta = usePropietarios({
    q: busquedaDiferida || undefined,
    activo: soloActivos ? true : undefined,
    pagina: 1,
    porPagina: 10,
  });
  // Mientras se escribe o llega la consulta nueva no se muestran resultados viejos: evita elegir uno que no coincide.
  const resultadosVigentes = busqueda.trim() === busquedaDiferida && !consulta.isPlaceholderData;

  return (
    <Combobox<PropietarioDeMascota>
      etiqueta={etiqueta}
      ocultarEtiqueta={ocultarEtiqueta}
      placeholder={placeholder}
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      opciones={resultadosVigentes ? (consulta.data?.datos ?? []) : []}
      cargando={!resultadosVigentes || consulta.isFetching}
      obtenerClave={(propietario) => propietario.id}
      obtenerTexto={(propietario) => `${propietario.nombreCompleto} · ${propietario.documento}`}
      renderOpcion={(propietario) => (
        <span className="flex flex-col">
          <span className="font-medium">{propietario.nombreCompleto}</span>
          <span className="text-xs text-texto-suave">
            Documento {propietario.documento}
            {!propietario.activo && ' · Inactivo'}
          </span>
        </span>
      )}
      mensajeVacio={
        consulta.isError
          ? 'No se pudieron cargar los propietarios'
          : busquedaDiferida
            ? `Ningún propietario${soloActivos ? ' activo' : ''} coincide con «${busquedaDiferida}»`
            : 'No hay propietarios registrados'
      }
      seleccion={seleccion}
      onSeleccionar={onSeleccionar}
      permitirLimpiar={permitirLimpiar}
      error={error}
      ayuda={ayuda}
    />
  );
}
