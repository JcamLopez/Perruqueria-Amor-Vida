import { Pencil, Power } from 'lucide-react';
import { BadgeVisibilidad } from '../../components/BadgeVisibilidad';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { ETIQUETAS_ALCANCE_FIDELIZACION, ETIQUETAS_PERIODICIDAD } from '../../config/fidelizacion';
import type { Campana } from '../../types/fidelizacion.types';
import { BadgeEstadoCampana } from './BadgesFidelizacion';
import { textoMeta, textoVigenciaCampana } from './textosFidelizacion';

interface CampanasTablaProps {
  campanas: Campana[];
  onEditar: (campana: Campana) => void;
  onCambiarEstado: (campana: Campana) => void;
}

function Titulo({ campana }: { campana: Campana }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="font-semibold text-texto">{campana.titulo}</span>
      <span className="line-clamp-1 text-xs font-normal text-texto-suave">{campana.descripcion}</span>
    </div>
  );
}

const COLUMNAS: ColumnaTabla<Campana>[] = [
  { clave: 'campana', encabezado: 'Campaña', celda: (campana) => <Titulo campana={campana} />, ocultarEnMovil: true },
  {
    clave: 'meta',
    encabezado: 'Meta',
    celda: (campana) => (
      <span className="flex flex-col">
        <span className="tabular-nums">{textoMeta(campana)}</span>
        <span className="text-xs text-texto-suave">{ETIQUETAS_ALCANCE_FIDELIZACION[campana.alcance]}</span>
      </span>
    ),
  },
  {
    clave: 'periodo',
    encabezado: 'Periodo',
    celda: (campana) => (
      <span className="flex flex-col">
        <span>{ETIQUETAS_PERIODICIDAD[campana.periodicidad]}</span>
        <span className="text-xs text-texto-suave">{textoVigenciaCampana(campana)}</span>
      </span>
    ),
  },
  { clave: 'recompensa', encabezado: 'Recompensa', celda: (campana) => campana.recompensa },
  {
    clave: 'visibilidad',
    encabezado: 'Página pública',
    celda: (campana) => <BadgeVisibilidad visiblePublico={campana.visiblePublico} />,
  },
  { clave: 'estado', encabezado: 'Estado', celda: (campana) => <BadgeEstadoCampana estado={campana.estado} /> },
];

export function CampanasTabla({ campanas, onEditar, onCambiarEstado }: CampanasTablaProps) {
  return (
    <Table
      etiquetaTabla="Campañas de fidelización"
      filas={campanas}
      columnas={COLUMNAS}
      obtenerClave={(campana) => campana.id}
      tituloMovil={(campana) => <Titulo campana={campana} />}
      acciones={(campana) => (
        <>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(campana)}
            aria-label={`Editar ${campana.titulo}`}
            title="Editar"
          >
            <span className="md:sr-only">Editar</span>
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(campana)}
            aria-label={`${campana.activo ? 'Pausar' : 'Activar'} ${campana.titulo}`}
            title={campana.activo ? 'Pausar' : 'Activar'}
          >
            <span className="md:sr-only">{campana.activo ? 'Pausar' : 'Activar'}</span>
          </Button>
        </>
      )}
    />
  );
}
