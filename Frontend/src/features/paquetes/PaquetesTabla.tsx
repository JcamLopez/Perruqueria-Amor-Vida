import { Layers, Pencil, Power, TriangleAlert } from 'lucide-react';
import { BadgeVisibilidad } from '../../components/BadgeVisibilidad';
import { MiniaturaCatalogo } from '../../components/MiniaturaCatalogo';
import { Badge, BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Paquete } from '../../types/paquetes.types';
import { formatearCOP } from '../../utils/moneda';

interface PaquetesTablaProps {
  paquetes: Paquete[];
  // Sin estas funciones (usuario sin paquetes.gestionar) la tabla es de solo lectura.
  onEditar?: (paquete: Paquete) => void;
  onCambiarEstado?: (paquete: Paquete) => void;
}

function NombrePaquete({ paquete }: { paquete: Paquete }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MiniaturaCatalogo nombre={paquete.nombre} imagenUrl={paquete.imagenUrl} icono={Layers} elemento="paquete" />
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold text-texto">{paquete.nombre}</span>
        {paquete.descripcion && (
          <span className="line-clamp-1 text-xs font-normal text-texto-suave">{paquete.descripcion}</span>
        )}
      </div>
    </div>
  );
}

function ServiciosIncluidos({ paquete }: { paquete: Paquete }) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <ul className="flex flex-wrap gap-1" aria-label={`Servicios de ${paquete.nombre}`}>
        {paquete.servicios.map((servicio) => (
          <li key={servicio.id}>
            <Badge tono={servicio.activo ? 'neutro' : 'peligro'} className="whitespace-normal">
              {servicio.nombre}
              {!servicio.activo && ' (inactivo)'}
            </Badge>
          </li>
        ))}
      </ul>
      {paquete.tieneServiciosInactivos && (
        <span className="flex items-center gap-1 text-xs font-medium text-peligro">
          <TriangleAlert aria-hidden className="size-3.5" />
          Incluye un servicio inactivo
        </span>
      )}
    </div>
  );
}

function PrecioPaquete({ paquete }: { paquete: Paquete }) {
  const { ahorro, sumaIndividual, porcentajeAhorro } = paquete.comparativo;
  return (
    <div className="flex flex-col tabular-nums md:items-end">
      <span className="font-semibold whitespace-nowrap text-texto">{formatearCOP(paquete.precio)}</span>
      <span className="text-xs whitespace-nowrap text-texto-suave">Por separado {formatearCOP(sumaIndividual)}</span>
      {ahorro > 0 && (
        <span className="text-xs font-medium whitespace-nowrap text-exito">
          Ahorra {formatearCOP(ahorro)} ({Math.round(porcentajeAhorro)} %)
        </span>
      )}
    </div>
  );
}

export function PaquetesTabla({ paquetes, onEditar, onCambiarEstado }: PaquetesTablaProps) {
  const columnas: ColumnaTabla<Paquete>[] = [
    {
      clave: 'paquete',
      encabezado: 'Paquete',
      celda: (paquete) => <NombrePaquete paquete={paquete} />,
      ocultarEnMovil: true,
    },
    { clave: 'servicios', encabezado: 'Servicios', celda: (paquete) => <ServiciosIncluidos paquete={paquete} /> },
    {
      clave: 'precio',
      encabezado: 'Precio',
      celda: (paquete) => <PrecioPaquete paquete={paquete} />,
      className: 'md:text-right',
    },
    { clave: 'estado', encabezado: 'Estado', celda: (paquete) => <BadgeEstado activo={paquete.activo} /> },
    {
      clave: 'visibilidad',
      encabezado: 'Página pública',
      celda: (paquete) => <BadgeVisibilidad visiblePublico={paquete.visiblePublico} />,
    },
  ];

  const acciones =
    onEditar && onCambiarEstado
      ? (paquete: Paquete) => (
          <>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Pencil aria-hidden className="size-4" />}
              onClick={() => onEditar(paquete)}
              aria-label={`Editar ${paquete.nombre}`}
              title="Editar"
            >
              {/* Solo icono en escritorio; con texto en las tarjetas móviles. */}
              <span className="md:sr-only">Editar</span>
            </Button>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Power aria-hidden className="size-4" />}
              onClick={() => onCambiarEstado(paquete)}
              aria-label={`${paquete.activo ? 'Desactivar' : 'Activar'} ${paquete.nombre}`}
              title={paquete.activo ? 'Desactivar' : 'Activar'}
            >
              <span className="md:sr-only">{paquete.activo ? 'Desactivar' : 'Activar'}</span>
            </Button>
          </>
        )
      : undefined;

  return (
    <Table
      etiquetaTabla="Paquetes"
      filas={paquetes}
      columnas={columnas}
      obtenerClave={(paquete) => paquete.id}
      tituloMovil={(paquete) => <NombrePaquete paquete={paquete} />}
      acciones={acciones}
    />
  );
}
