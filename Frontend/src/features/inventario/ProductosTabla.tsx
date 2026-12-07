import { Package, Pencil, Power } from 'lucide-react';
import { BadgeVisibilidad } from '../../components/BadgeVisibilidad';
import { MiniaturaCatalogo } from '../../components/MiniaturaCatalogo';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Producto } from '../../types/inventario.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { BadgesStock, BadgesVencimiento } from './BadgesProducto';

interface ProductosTablaProps {
  productos: Producto[];
  // Sin estas funciones es la consulta rápida (RF-13): solo lectura, sin estado ni visibilidad.
  onEditar?: (producto: Producto) => void;
  onCambiarEstado?: (producto: Producto) => void;
}

function NombreProducto({ producto }: { producto: Producto }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MiniaturaCatalogo nombre={producto.nombre} imagenUrl={producto.imagenUrl} icono={Package} elemento="producto" />
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold text-texto">{producto.nombre}</span>
        {producto.descripcion && (
          <span className="line-clamp-1 text-xs font-normal text-texto-suave">{producto.descripcion}</span>
        )}
      </div>
    </div>
  );
}

function Disponibilidad({ producto }: { producto: Producto }) {
  const unidades = producto.stockActual === 1 ? '1 unidad' : `${producto.stockActual} unidades`;
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="font-semibold tabular-nums">{unidades}</span>
      <BadgesStock producto={producto} />
      <BadgesVencimiento producto={producto} />
      {producto.fechaVencimiento && (
        <span className="text-xs text-texto-suave">Vence el {formatearFechaCalendario(producto.fechaVencimiento)}</span>
      )}
    </div>
  );
}

export function ProductosTabla({ productos, onEditar, onCambiarEstado }: ProductosTablaProps) {
  const gestiona = onEditar !== undefined && onCambiarEstado !== undefined;
  const columnas: ColumnaTabla<Producto>[] = [
    {
      clave: 'producto',
      encabezado: 'Producto',
      celda: (producto) => <NombreProducto producto={producto} />,
      ocultarEnMovil: true,
    },
    { clave: 'categoria', encabezado: 'Categoría', celda: (producto) => producto.categoria.nombre },
    {
      clave: 'precio',
      encabezado: 'Precio',
      celda: (producto) => (
        <span className="font-semibold whitespace-nowrap tabular-nums">{formatearCOP(producto.precioVenta)}</span>
      ),
      className: 'md:text-right',
    },
    { clave: 'stock', encabezado: 'Disponibilidad', celda: (producto) => <Disponibilidad producto={producto} /> },
  ];
  if (gestiona) {
    columnas.push(
      { clave: 'estado', encabezado: 'Estado', celda: (producto) => <BadgeEstado activo={producto.activo} /> },
      {
        clave: 'visibilidad',
        encabezado: 'Página pública',
        celda: (producto) => <BadgeVisibilidad visiblePublico={producto.visiblePublico} />,
      },
    );
  }

  const acciones = gestiona
    ? (producto: Producto) => (
        <>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(producto)}
            aria-label={`Editar ${producto.nombre}`}
            title="Editar"
          >
            <span className="md:sr-only">Editar</span>
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(producto)}
            aria-label={`${producto.activo ? 'Desactivar' : 'Activar'} ${producto.nombre}`}
            title={producto.activo ? 'Desactivar' : 'Activar'}
          >
            <span className="md:sr-only">{producto.activo ? 'Desactivar' : 'Activar'}</span>
          </Button>
        </>
      )
    : undefined;

  return (
    <Table
      etiquetaTabla="Productos"
      filas={productos}
      columnas={columnas}
      obtenerClave={(producto) => producto.id}
      tituloMovil={(producto) => <NombreProducto producto={producto} />}
      acciones={acciones}
    />
  );
}
