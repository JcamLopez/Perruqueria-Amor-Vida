import { useState } from 'react';
import { Combobox } from '../../components/ui/Combobox';
import { Select } from '../../components/ui/Select';
import { useRecomendables } from '../../hooks/useNoticias';
import type { Noticia, TipoRecomendacion } from '../../types/noticias.types';
import { ETIQUETA_RECOMENDACION } from '../../utils/noticias';

export type TipoElegido = TipoRecomendacion | 'NINGUNO';

interface SelectorRecomendacionProps {
  tipo: TipoElegido;
  itemId: number | null;
  // La guardada, para mostrar su nombre aunque ya esté inactiva.
  actual: Noticia['recomendacion'];
  error?: string;
  onCambiar: (tipo: TipoElegido, itemId: number | null) => void;
}

const OPCIONES = [
  { valor: 'NINGUNO', etiqueta: 'Ninguno' },
  ...Object.entries(ETIQUETA_RECOMENDACION).map(([valor, etiqueta]) => ({ valor, etiqueta })),
];

const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function SelectorRecomendacion({ tipo, itemId, actual, error, onCambiar }: SelectorRecomendacionProps) {
  const recomendables = useRecomendables();
  const [busqueda, setBusqueda] = useState('');
  const items = tipo === 'NINGUNO' ? [] : (recomendables.data?.[tipo] ?? []);
  const guardado = actual && actual.tipo === tipo && actual.id === itemId ? actual : null;
  const seleccion =
    items.find((item) => item.id === itemId) ??
    (guardado ? { id: guardado.id, nombre: `${guardado.nombre}${guardado.activo ? '' : ' (inactivo)'}` } : null);

  return (
    <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
      <Select
        etiqueta="Recomendar al final"
        opciones={OPCIONES}
        value={tipo}
        onChange={(evento) => onCambiar(evento.target.value as TipoElegido, null)}
      />
      {tipo !== 'NINGUNO' && (
        <Combobox
          etiqueta={ETIQUETA_RECOMENDACION[tipo]}
          placeholder="Escribe para buscar"
          busqueda={busqueda}
          onCambiarBusqueda={setBusqueda}
          opciones={items.filter((item) => normalizar(item.nombre).includes(normalizar(busqueda)))}
          obtenerClave={(item) => item.id}
          obtenerTexto={(item) => item.nombre}
          seleccion={seleccion}
          onSeleccionar={(item) => onCambiar(tipo, item?.id ?? null)}
          cargando={recomendables.isPending}
          permitirLimpiar
          error={error}
          ayuda="Solo ítems activos. Si luego se oculta, no se muestra."
        />
      )}
    </div>
  );
}
