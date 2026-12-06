import { KeyRound, Pencil, Power } from 'lucide-react';
import { Badge, BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import type { Usuario } from '../../types/auth.types';

interface UsuariosTablaProps {
  usuarios: Usuario[];
  idUsuarioActual: number | null;
  onEditar: (usuario: Usuario) => void;
  onCambiarEstado: (usuario: Usuario) => void;
  onRestablecerPassword: (usuario: Usuario) => void;
}

function NombreUsuario({ usuario, esActual }: { usuario: Usuario; esActual: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-texto">{usuario.nombreCompleto}</span>
        {esActual && <Badge tono="acento">Tú</Badge>}
      </div>
      <span className="truncate text-xs font-normal text-texto-suave md:hidden">{usuario.correo}</span>
    </div>
  );
}

export function UsuariosTabla({
  usuarios,
  idUsuarioActual,
  onEditar,
  onCambiarEstado,
  onRestablecerPassword,
}: UsuariosTablaProps) {
  const columnas: ColumnaTabla<Usuario>[] = [
    {
      clave: 'nombre',
      encabezado: 'Nombre',
      celda: (usuario) => <NombreUsuario usuario={usuario} esActual={usuario.id === idUsuarioActual} />,
      ocultarEnMovil: true,
    },
    {
      clave: 'correo',
      encabezado: 'Correo',
      celda: (usuario) => (
        <span title={usuario.correo} className="block max-w-[15rem] truncate text-texto-suave">
          {usuario.correo}
        </span>
      ),
      ocultarEnMovil: true,
    },
    {
      clave: 'rol',
      encabezado: 'Rol',
      celda: (usuario) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {usuario.rol.nombre}
          {!usuario.rol.activo && <Badge>Rol inactivo</Badge>}
        </span>
      ),
    },
    { clave: 'estado', encabezado: 'Estado', celda: (usuario) => <BadgeEstado activo={usuario.activo} /> },
  ];

  return (
    <Table
      etiquetaTabla="Usuarios del panel"
      filas={usuarios}
      columnas={columnas}
      obtenerClave={(usuario) => usuario.id}
      tituloMovil={(usuario) => <NombreUsuario usuario={usuario} esActual={usuario.id === idUsuarioActual} />}
      acciones={(usuario) => (
        <>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => onEditar(usuario)}
            aria-label={`Editar a ${usuario.nombreCompleto}`}
          >
            Editar
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<KeyRound aria-hidden className="size-4" />}
            onClick={() => onRestablecerPassword(usuario)}
            aria-label={`Restablecer contraseña de ${usuario.nombreCompleto}`}
          >
            Contraseña
          </Button>
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => onCambiarEstado(usuario)}
            aria-label={`${usuario.activo ? 'Desactivar' : 'Activar'} a ${usuario.nombreCompleto}`}
          >
            {usuario.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </>
      )}
    />
  );
}
