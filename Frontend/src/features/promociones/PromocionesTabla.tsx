import { Pencil, Power, TriangleAlert } from 'lucide-react';
import { BadgeVisibilidad } from '../../components/BadgeVisibilidad';
import { Badge, BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { ALCANCES_PROMOCION } from '../../config/promociones';
import type { Promocion } from '../../types/promociones.types';
import { BadgeVigencia } from './BadgeVigencia';
import { textoBeneficio, textoVigencia } from './textosPromocion';

interface PromocionesTablaProps {
  promociones: Promocion[];
  // Sin estas funciones (usuario sin promociones.gestionar) la tabla es de solo lectura.
  onEditar?: (promocion: Promocion) => void;
  onCambiarEstado?: (promocion: Promocion) => void;
}

function NombrePromocion({ promocion }: { promocion: Promocion }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="font-semibold text-texto">{promocion.nombre}</span>
      {promocion.descripcion && (
        <span className="line-clamp-1 text-xs font-normal text-texto-suave">{promocion.descripcion}</span>
      )}
    </div>
  );
}

function Alcance({ promocion }: { promocion: Promocion }) {
  if (promocion.aplicaA === 'GENERAL') {
    return <span className="text-texto">{ALCANCES_PROMOCION.GENERAL}</span>;
  }
  return (
    <div className="flex flex-col items-start gap-0.5">
      <span className="text-texto">{promocion.item?.nombre ?? 'Ítem no encontrado'}</span>
      <span className="text-xs text-texto-suave">{ALCANCES_PROMOCION[promocion.aplicaA]}</span>
      {promocion.itemInactivo && (
        <span className="flex items-center gap-1 text-xs font-medium text-peligro">
          <TriangleAlert aria-hidden className="size-3.5" />
          Ítem inactivo
        </span>
      )}
    </div>
  );
}

export function PromocionesTabla({ promociones, onEditar, onCambiarEstado }: PromocionesTablaProps) {
  const columnas: ColumnaTabla<Promocion>[] = [
    {
      clave: 'promocion',
      encabezado: 'Promoción',
      celda: (promocion) => <NombrePromocion promocion={promocion} />,
      ocultarEnMovil: true,
    },
    {
      clave: 'beneficio',
      encabezado: 'Beneficio',
      celda: (promocion) => (
        <Badge tono="acento" className="tabular-nums">
          {textoBeneficio(promocion)}
        </Badge>
      ),
    },
    { clave: 'alcance', encabezado: 'Aplica a', celda: (promocion) => <Alcance promocion={promocion} /> },
    {
      clave: 'vigencia',
      encabezado: 'Vigencia',
      celda: (promocion) => (
        <div className="flex flex-col items-start gap-1">
          <BadgeVigencia estado={promocion.estadoVigencia} />
          <span className="text-xs text-texto-suave">{textoVigencia(promocion)}</span>
        </div>
      ),
    },
    { clave: 'estado', encabezado: 'Estado', celda: (promocion) => <BadgeEstado activo={promocion.activo} /> },
    {
      clave: 'visibilidad',
      encabezado: 'Página pública',
      celda: (promocion) => <BadgeVisibilidad visiblePublico={promocion.visiblePublico} />,
    },
  ];

  const acciones =
    onEditar && onCambiarEstado
      ? (promocion: Promocion) => (
          <>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Pencil aria-hidden className="size-4" />}
              onClick={() => onEditar(promocion)}
              aria-label={`Editar ${promocion.nombre}`}
              title="Editar"
            >
              {/* Solo icono en escritorio; con texto en las tarjetas móviles. */}
              <span className="md:sr-only">Editar</span>
            </Button>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Power aria-hidden className="size-4" />}
              onClick={() => onCambiarEstado(promocion)}
              aria-label={`${promocion.activo ? 'Desactivar' : 'Activar'} ${promocion.nombre}`}
              title={promocion.activo ? 'Desactivar' : 'Activar'}
            >
              <span className="md:sr-only">{promocion.activo ? 'Desactivar' : 'Activar'}</span>
            </Button>
          </>
        )
      : undefined;

  return (
    <Table
      etiquetaTabla="Promociones"
      filas={promociones}
      columnas={columnas}
      obtenerClave={(promocion) => promocion.id}
      tituloMovil={(promocion) => <NombrePromocion promocion={promocion} />}
      acciones={acciones}
    />
  );
}
