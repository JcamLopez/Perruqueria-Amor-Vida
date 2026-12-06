import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import type { CatalogoOrden, TipoItemOrden } from '../../types/ordenes.types';
import { formatearCOP } from '../../utils/moneda';
import { claveItem, motivoBloqueo, type ItemConocido } from '../../utils/ordenes';

const OPCIONES: Array<{ valor: TipoItemOrden; etiqueta: string }> = [
  { valor: 'SERVICIO', etiqueta: 'Servicios' },
  { valor: 'PAQUETE', etiqueta: 'Paquetes' },
];

const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface SelectorItemsOrdenProps {
  catalogo: CatalogoOrden;
  lineas: Array<ItemConocido & { tipo: TipoItemOrden; id: number }>;
  onAgregar: (tipo: TipoItemOrden, id: number) => void;
  deshabilitado?: boolean;
}

// Catálogo activo para agregar a la orden; lo que se cobraría dos veces aparece bloqueado y explicado.
export function SelectorItemsOrden({ catalogo, lineas, onAgregar, deshabilitado }: SelectorItemsOrdenProps) {
  const [tipo, setTipo] = useState<TipoItemOrden>('SERVICIO');
  const [busqueda, setBusqueda] = useState('');
  const items: Array<ItemConocido & { id: number }> =
    tipo === 'SERVICIO' ? catalogo.servicios.map((s) => ({ ...s, servicios: [] })) : catalogo.paquetes;
  const filtrados = items.filter((item) => normalizar(item.nombre).includes(normalizar(busqueda.trim())));

  return (
    <div className="flex flex-col gap-3 border-t border-dashed border-borde pt-4">
      <ControlSegmentado etiqueta="Agregar" opciones={OPCIONES} valor={tipo} onCambiar={setTipo} />
      <CampoBusqueda
        etiqueta="Buscar en el catálogo"
        placeholder={tipo === 'SERVICIO' ? 'Buscar servicio' : 'Buscar paquete'}
        valor={busqueda}
        onCambiar={setBusqueda}
      />
      {filtrados.length === 0 ? (
        <p className="text-sm text-texto-suave">
          {items.length === 0 ? 'No hay ítems activos de este tipo.' : 'Nada coincide con la búsqueda.'}
        </p>
      ) : (
        <ul className="max-h-72 divide-y divide-borde overflow-y-auto rounded-control border border-borde">
          {filtrados.map((item) => {
            const motivo = motivoBloqueo({ ...item, tipo }, lineas);
            return (
              <li key={claveItem(tipo, item.id)} className="flex items-center gap-3 px-3 py-2.5">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                  <span className="font-medium text-texto">{item.nombre}</span>
                  <span className="text-texto-suave tabular-nums">{formatearCOP(item.precio)}</span>
                  {item.servicios.length > 0 && (
                    <span className="text-xs text-texto-suave">
                      Incluye: {item.servicios.map((servicio) => servicio.nombre).join(', ')}
                    </span>
                  )}
                  {motivo && <span className="text-xs font-medium text-marca-800">{motivo}</span>}
                </div>
                <Button
                  variante="secundario"
                  tamano="sm"
                  icono={<Plus aria-hidden className="size-4" />}
                  disabled={deshabilitado || motivo !== null}
                  aria-label={`Agregar ${item.nombre}`}
                  onClick={() => onAgregar(tipo, item.id)}
                >
                  Agregar
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
