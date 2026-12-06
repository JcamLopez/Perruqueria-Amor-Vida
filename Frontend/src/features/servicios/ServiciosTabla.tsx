import { Pencil, Power, Scissors } from 'lucide-react';
import { BadgeVisibilidad } from '../../components/BadgeVisibilidad';
import { MiniaturaCatalogo } from '../../components/MiniaturaCatalogo';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Servicio } from '../../types/servicios.types';
import { formatearCOP } from '../../utils/moneda';

interface ServiciosTablaProps {
  servicios: Servicio[];
  // Sin estas funciones (usuario sin servicios.gestionar) la tabla es de solo lectura.
  onEditar?: (servicio: Servicio) => void;
  onCambiarEstado?: (servicio: Servicio) => void;
}

function NombreServicio({ servicio }: { servicio: Servicio }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MiniaturaCatalogo
        nombre={servicio.nombre}
        imagenUrl={servicio.imagenUrl}
        icono={Scissors}
        elemento="servicio"
      />
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold text-texto">{servicio.nombre}</span>
        {servicio.descripcion && (
          <span className="line-clamp-1 text-xs font-normal text-texto-suave">{servicio.descripcion}</span>
        )}
      </div>
    </div>
  );
}

export function ServiciosTabla({ servicios, onEditar, onCambiarEstado }: ServiciosTablaProps) {
  const columnas: ColumnaTabla<Servicio>[] = [
    {
      clave: 'servicio',
      encabezado: 'Servicio',
      celda: (servicio) => <NombreServicio servicio={servicio} />,
      ocultarEnMovil: true,
    },
    {
      clave: 'precio',
      encabezado: 'Precio',
      celda: (servicio) => <span className="whitespace-nowrap tabular-nums">{formatearCOP(servicio.precio)}</span>,
      className: 'md:text-right',
    },
    { clave: 'estado', encabezado: 'Estado', celda: (servicio) => <BadgeEstado activo={servicio.activo} /> },
    {
      clave: 'visibilidad',
      encabezado: 'Página pública',
      celda: (servicio) => <BadgeVisibilidad visiblePublico={servicio.visiblePublico} />,
    },
  ];

  const acciones =
    onEditar && onCambiarEstado
      ? (servicio: Servicio) => (
          <>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Pencil aria-hidden className="size-4" />}
              onClick={() => onEditar(servicio)}
              aria-label={`Editar ${servicio.nombre}`}
              title="Editar"
            >
              {/* Solo icono en escritorio; con texto en las tarjetas móviles. */}
              <span className="md:sr-only">Editar</span>
            </Button>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Power aria-hidden className="size-4" />}
              onClick={() => onCambiarEstado(servicio)}
              aria-label={`${servicio.activo ? 'Desactivar' : 'Activar'} ${servicio.nombre}`}
              title={servicio.activo ? 'Desactivar' : 'Activar'}
            >
              <span className="md:sr-only">{servicio.activo ? 'Desactivar' : 'Activar'}</span>
            </Button>
          </>
        )
      : undefined;

  return (
    <Table
      etiquetaTabla="Servicios"
      filas={servicios}
      columnas={columnas}
      obtenerClave={(servicio) => servicio.id}
      tituloMovil={(servicio) => <NombreServicio servicio={servicio} />}
      acciones={acciones}
    />
  );
}
