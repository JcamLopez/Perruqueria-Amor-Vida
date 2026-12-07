import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { usePaquetesActivos } from '../../hooks/usePaquetes';
import { useServiciosActivos } from '../../hooks/useServicios';
import { extraerMensajeError } from '../../services/api';
import type { ItemPromocion } from '../../types/promociones.types';
import { formatearCOP } from '../../utils/moneda';

interface SelectorItemPromocionProps {
  tipo: 'SERVICIO' | 'PAQUETE';
  seleccionId: number | null;
  // Ítem que la promoción ya tenía guardado (puede estar inactivo y no venir en la lista).
  itemGuardado: ItemPromocion | null;
  onSeleccionar: (item: ItemPromocion | null) => void;
  error?: string;
  deshabilitado?: boolean;
}

const TEXTOS = {
  SERVICIO: { etiqueta: 'Servicio', plural: 'servicios' },
  PAQUETE: { etiqueta: 'Paquete', plural: 'paquetes' },
} as const;

// Sin tildes ni mayúsculas, para que "bano" encuentre "Baño".
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

// Elige el servicio o paquete activo al que aplica la promoción.
export function SelectorItemPromocion({
  tipo,
  seleccionId,
  itemGuardado,
  onSeleccionar,
  error,
  deshabilitado,
}: SelectorItemPromocionProps) {
  const [busqueda, setBusqueda] = useState('');
  const servicios = useServiciosActivos(tipo === 'SERVICIO');
  const paquetes = usePaquetesActivos(tipo === 'PAQUETE');
  const consulta = tipo === 'SERVICIO' ? servicios : paquetes;
  const { etiqueta, plural } = TEXTOS[tipo];

  const activos: ItemPromocion[] = consulta.data ?? [];
  const termino = normalizar(busqueda.trim());
  const opciones = activos.filter((item) => normalizar(item.nombre).includes(termino));
  const seleccion =
    activos.find((item) => item.id === seleccionId) ?? (itemGuardado?.id === seleccionId ? itemGuardado : null);

  return (
    <Combobox<ItemPromocion>
      etiqueta={etiqueta}
      placeholder={`Busca entre los ${plural} activos`}
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      opciones={opciones}
      cargando={consulta.isPending}
      obtenerClave={(item) => item.id}
      obtenerTexto={(item) => `${item.nombre} · ${formatearCOP(item.precio)}${item.activo ? '' : ' (inactivo)'}`}
      renderOpcion={(item) => (
        <span className="flex flex-col">
          <span className="font-medium">{item.nombre}</span>
          <span className="text-xs text-texto-suave tabular-nums">{formatearCOP(item.precio)}</span>
        </span>
      )}
      mensajeVacio={
        consulta.isError ? extraerMensajeError(consulta.error) : `No hay ${plural} activos que coincidan`
      }
      seleccion={seleccion}
      onSeleccionar={onSeleccionar}
      error={error}
      deshabilitado={deshabilitado}
    />
  );
}
