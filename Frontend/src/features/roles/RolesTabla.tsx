import { Lock, Pencil, Power } from 'lucide-react';
import { Badge, BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Rol } from '../../types/roles.types';

interface RolesTablaProps {
  roles: Rol[];
  onEditar: (rol: Rol) => void;
  onCambiarEstado: (rol: Rol) => void;
}

function NombreRol({ rol }: { rol: Rol }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-texto">{rol.nombre}</span>
        {rol.esSistema && (
          <Badge tono="marca" icono={<Lock aria-hidden className="size-3" />}>
            Rol del sistema
          </Badge>
        )}
      </div>
      {rol.descripcion && <span className="text-xs font-normal text-texto-suave">{rol.descripcion}</span>}
    </div>
  );
}

function textoPermisos(cantidad: number): string {
  return cantidad === 1 ? '1 permiso' : `${cantidad} permisos`;
}

export function RolesTabla({ roles, onEditar, onCambiarEstado }: RolesTablaProps) {
  const columnas: ColumnaTabla<Rol>[] = [
    { clave: 'rol', encabezado: 'Rol', celda: (rol) => <NombreRol rol={rol} />, ocultarEnMovil: true },
    {
      clave: 'permisos',
      encabezado: 'Permisos',
      celda: (rol) => textoPermisos(rol.permisos.length),
      className: 'whitespace-nowrap',
    },
    { clave: 'estado', encabezado: 'Estado', celda: (rol) => <BadgeEstado activo={rol.activo} /> },
  ];

  return (
    <Table
      etiquetaTabla="Roles del sistema"
      filas={roles}
      columnas={columnas}
      obtenerClave={(rol) => rol.id}
      tituloMovil={(rol) => <NombreRol rol={rol} />}
      acciones={(rol) => (
        <>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(rol)}
            aria-label={`Editar rol ${rol.nombre}`}
          >
            Editar
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(rol)}
            disabled={rol.esSistema}
            title={rol.esSistema ? 'El rol del sistema no se puede desactivar' : undefined}
            aria-label={`${rol.activo ? 'Desactivar' : 'Activar'} rol ${rol.nombre}`}
          >
            {rol.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </>
      )}
    />
  );
}
