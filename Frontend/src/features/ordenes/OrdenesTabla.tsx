import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clasesBoton } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { estaAbierta } from '../../config/ordenes';
import type { Orden } from '../../types/ordenes.types';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { IconoEspecie } from '../mascotas/BadgesMascota';
import { AccionCobro } from './AccionCobro';
import { BotonesEstado, type CambioEstado } from './AccionesEstado';
import { AlertasOrden, BadgeCobro, BadgeEstadoOrden } from './BadgesOrden';

function Mascota({ orden }: { orden: Orden }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <IconoEspecie especie={orden.mascota.especie} />
      <Link to={`/panel/ordenes/${orden.id}`} className="font-semibold text-marca-700 hover:underline">
        {orden.mascota.nombre}
      </Link>
      <AlertasOrden orden={orden} />
    </span>
  );
}

const COLUMNAS: ColumnaTabla<Orden>[] = [
  { clave: 'mascota', encabezado: 'Mascota', celda: (orden) => <Mascota orden={orden} />, ocultarEnMovil: true },
  { clave: 'fecha', encabezado: 'Fecha', celda: (orden) => formatearFechaHora(orden.fechaAtencion) },
  {
    clave: 'propietario',
    encabezado: 'Propietario',
    celda: (orden) => (
      <span className="flex flex-col">
        <span>{orden.propietario.nombreCompleto}</span>
        <span className="text-xs text-texto-suave">{orden.propietario.documento}</span>
      </span>
    ),
  },
  {
    clave: 'estado',
    encabezado: 'Estado',
    celda: (orden) => (
      <span className="flex flex-wrap gap-1.5">
        <BadgeEstadoOrden estado={orden.estado} />
        <BadgeCobro orden={orden} />
      </span>
    ),
  },
  {
    clave: 'total',
    encabezado: 'Total',
    celda: (orden) => <span className="font-semibold tabular-nums">{formatearCOP(orden.total)}</span>,
    className: 'text-right',
  },
];

export function OrdenesTabla({ ordenes, onElegir }: { ordenes: Orden[]; onElegir: (cambio: CambioEstado) => void }) {
  return (
    <Table
      filas={ordenes}
      columnas={COLUMNAS}
      obtenerClave={(orden) => orden.id}
      etiquetaTabla="Órdenes de servicio"
      tituloMovil={(orden) => <Mascota orden={orden} />}
      resaltarFila={(orden) => (orden.mascota.esBravo && estaAbierta(orden.estado) ? 'peligro' : undefined)}
      acciones={(orden) => (
        <>
          <Link to={`/panel/ordenes/${orden.id}`} className={clasesBoton('fantasma', 'sm')}>
            <Eye aria-hidden className="size-4" />
            Ver
          </Link>
          <BotonesEstado orden={orden} onElegir={onElegir} />
          <AccionCobro orden={orden} />
        </>
      )}
    />
  );
}
