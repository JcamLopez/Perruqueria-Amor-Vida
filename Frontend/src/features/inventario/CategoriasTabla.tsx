import { Pencil, Power } from 'lucide-react';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Categoria } from '../../types/inventario.types';

interface CategoriasTablaProps {
  categorias: Categoria[];
  onEditar: (categoria: Categoria) => void;
  onCambiarEstado: (categoria: Categoria) => void;
}

const COLUMNAS: ColumnaTabla<Categoria>[] = [
  {
    clave: 'nombre',
    encabezado: 'Categoría',
    celda: (categoria) => <span className="font-semibold">{categoria.nombre}</span>,
    ocultarEnMovil: true,
  },
  {
    clave: 'descripcion',
    encabezado: 'Descripción',
    celda: (categoria) => categoria.descripcion ?? <span className="text-texto-suave">Sin descripción</span>,
  },
  {
    clave: 'productos',
    encabezado: 'Productos',
    celda: (categoria) => <span className="tabular-nums">{categoria.totalProductos ?? 0}</span>,
  },
  { clave: 'estado', encabezado: 'Estado', celda: (categoria) => <BadgeEstado activo={categoria.activo} /> },
];

export function CategoriasTabla({ categorias, onEditar, onCambiarEstado }: CategoriasTablaProps) {
  return (
    <Table
      etiquetaTabla="Categorías de productos"
      filas={categorias}
      columnas={COLUMNAS}
      obtenerClave={(categoria) => categoria.id}
      tituloMovil={(categoria) => categoria.nombre}
      acciones={(categoria) => (
        <>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(categoria)}
            aria-label={`Editar ${categoria.nombre}`}
          >
            Editar
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(categoria)}
            aria-label={`${categoria.activo ? 'Desactivar' : 'Activar'} ${categoria.nombre}`}
          >
            {categoria.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </>
      )}
    />
  );
}
