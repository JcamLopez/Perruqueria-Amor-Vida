import { Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { clasesBoton } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { ETIQUETAS_METODO_PAGO } from '../../config/ventas';
import type { Venta } from '../../types/ventas.types';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { nombreCliente, numeroVenta, resumenItemsVenta } from './textosVenta';

function Numero({ venta }: { venta: Venta }) {
  return (
    <Link to={`/panel/ventas/${venta.id}`} className="font-semibold text-marca-700 tabular-nums hover:underline">
      {numeroVenta(venta.id)}
    </Link>
  );
}

const COLUMNAS: ColumnaTabla<Venta>[] = [
  { clave: 'numero', encabezado: 'Venta', celda: (venta) => <Numero venta={venta} />, ocultarEnMovil: true },
  { clave: 'fecha', encabezado: 'Fecha', celda: (venta) => formatearFechaHora(venta.fechaVenta) },
  {
    clave: 'cliente',
    encabezado: 'Cliente',
    celda: (venta) => (
      <span className="flex flex-col">
        <span className={venta.propietario ? undefined : 'text-texto-suave'}>{nombreCliente(venta)}</span>
        {venta.propietario && <span className="text-xs text-texto-suave">{venta.propietario.documento}</span>}
      </span>
    ),
  },
  {
    clave: 'items',
    encabezado: 'Detalle',
    celda: (venta) => <span className="line-clamp-2 max-w-xs">{resumenItemsVenta(venta)}</span>,
  },
  { clave: 'metodo', encabezado: 'Pago', celda: (venta) => <Badge>{ETIQUETAS_METODO_PAGO[venta.metodoPago]}</Badge> },
  {
    clave: 'total',
    encabezado: 'Total',
    celda: (venta) => <span className="font-semibold whitespace-nowrap tabular-nums">{formatearCOP(venta.total)}</span>,
    className: 'text-right',
  },
];

export function VentasTabla({ ventas }: { ventas: Venta[] }) {
  return (
    <Table
      filas={ventas}
      columnas={COLUMNAS}
      obtenerClave={(venta) => venta.id}
      etiquetaTabla="Ventas"
      tituloMovil={(venta) => <Numero venta={venta} />}
      acciones={(venta) => (
        <Link
          to={`/panel/ventas/${venta.id}`}
          aria-label={`Ver el recibo ${numeroVenta(venta.id)}`}
          className={clasesBoton('fantasma', 'sm')}
        >
          <Eye aria-hidden className="size-4" />
          Recibo
        </Link>
      )}
    />
  );
}
