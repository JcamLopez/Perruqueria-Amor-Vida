import { Eye, Pencil, Power } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { PropietarioListado } from '../../types/propietarios.types';
import { formatearTelefono } from '../../utils/documento';

interface PropietariosTablaProps {
  propietarios: PropietarioListado[];
  onEditar: (propietario: PropietarioListado) => void;
  onCambiarEstado: (propietario: PropietarioListado) => void;
}

function textoMascotas(total: number): string {
  if (total === 0) return 'Ninguna activa';
  return total === 1 ? '1 activa' : `${total} activas`;
}

export function PropietariosTabla({ propietarios, onEditar, onCambiarEstado }: PropietariosTablaProps) {
  const columnas: ColumnaTabla<PropietarioListado>[] = [
    {
      clave: 'nombre',
      encabezado: 'Nombre',
      celda: (propietario) => (
        <Link to={`/panel/propietarios/${propietario.id}`} className="font-semibold text-texto hover:text-marca-700">
          {propietario.nombreCompleto}
        </Link>
      ),
      ocultarEnMovil: true,
    },
    {
      clave: 'documento',
      encabezado: 'Documento',
      celda: (propietario) => <span className="whitespace-nowrap">{propietario.documento}</span>,
    },
    {
      clave: 'telefono',
      encabezado: 'Teléfono',
      celda: (propietario) => (
        <a href={`tel:${propietario.telefono.replace(/[^\d+]/g, '')}`} className="whitespace-nowrap text-marca-700 hover:underline">
          {formatearTelefono(propietario.telefono)}
        </a>
      ),
    },
    {
      clave: 'mascotas',
      encabezado: 'Mascotas',
      celda: (propietario) => (
        <span className={propietario.totalMascotasActivas === 0 ? 'whitespace-nowrap text-texto-suave' : 'whitespace-nowrap'}>
          {textoMascotas(propietario.totalMascotasActivas)}
        </span>
      ),
    },
    { clave: 'estado', encabezado: 'Estado', celda: (propietario) => <BadgeEstado activo={propietario.activo} /> },
  ];

  return (
    <Table
      etiquetaTabla="Propietarios"
      filas={propietarios}
      columnas={columnas}
      obtenerClave={(propietario) => propietario.id}
      tituloMovil={(propietario) => (
        <Link to={`/panel/propietarios/${propietario.id}`} className="hover:text-marca-700">
          {propietario.nombreCompleto}
        </Link>
      )}
      acciones={(propietario) => (
        <>
          <Link
            to={`/panel/propietarios/${propietario.id}`}
            className={clasesBoton('fantasma', 'sm')}
            aria-label={`Ver ficha de ${propietario.nombreCompleto}`}
          >
            <Eye aria-hidden className="size-4" />
            Ver
          </Link>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(propietario)}
            aria-label={`Editar a ${propietario.nombreCompleto}`}
            title="Editar"
          >
            {/* Solo icono en escritorio; con texto en las tarjetas móviles. */}
            <span className="md:sr-only">Editar</span>
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(propietario)}
            aria-label={`${propietario.activo ? 'Desactivar' : 'Activar'} a ${propietario.nombreCompleto}`}
            title={propietario.activo ? 'Desactivar' : 'Activar'}
          >
            <span className="md:sr-only">{propietario.activo ? 'Desactivar' : 'Activar'}</span>
          </Button>
        </>
      )}
    />
  );
}
