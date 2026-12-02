import { Plus } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RolesTabla } from '../../features/roles/RolesTabla';
import { RolFormModal } from '../../features/roles/RolFormModal';
import { useCambiarEstadoRol, useRoles } from '../../hooks/useRoles';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Rol } from '../../types/roles.types';

export function RolesPage() {
  const toast = useToast();
  const roles = useRoles();
  const cambiarEstado = useCambiarEstadoRol();
  const [formulario, setFormulario] = useState<{ abierto: boolean; rol: Rol | null }>({ abierto: false, rol: null });
  const [rolEstado, setRolEstado] = useState<Rol | null>(null);

  async function confirmarCambioEstado() {
    if (!rolEstado) return;
    const activar = !rolEstado.activo;
    try {
      await cambiarEstado.mutateAsync({ id: rolEstado.id, activo: activar });
      toast.exito(activar ? 'Rol activado' : 'Rol desactivado');
      setRolEstado(null);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <>
      <MetaPrivada titulo="Roles y permisos" />
      <EncabezadoPagina
        titulo="Roles y permisos"
        descripcion="Define qué puede hacer cada perfil del equipo. Un rol desactivado bloquea el acceso de quienes lo tienen."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setFormulario({ abierto: true, rol: null })}
            className="w-full sm:w-auto"
          >
            Crear rol
          </Button>
        }
      />

      <EstadoConsulta
        cargando={roles.isPending}
        error={roles.isError ? extraerMensajeError(roles.error) : null}
        vacio={(roles.data?.length ?? 0) === 0}
        textoCargando="Cargando roles"
        mensajeVacio="Aún no hay roles. Crea el primero para asignarlo a tu equipo."
        onReintentar={() => void roles.refetch()}
      >
        <RolesTabla
          roles={roles.data ?? []}
          onEditar={(rol) => setFormulario({ abierto: true, rol })}
          onCambiarEstado={setRolEstado}
        />
      </EstadoConsulta>

      <RolFormModal
        abierto={formulario.abierto}
        rol={formulario.rol}
        onCerrar={() => setFormulario((actual) => ({ ...actual, abierto: false }))}
      />

      <ConfirmDialog
        abierto={rolEstado !== null}
        titulo={rolEstado?.activo ? `¿Desactivar el rol ${rolEstado.nombre}?` : `¿Activar el rol ${rolEstado?.nombre ?? ''}?`}
        textoConfirmar={rolEstado?.activo ? 'Desactivar rol' : 'Activar rol'}
        variante={rolEstado?.activo ? 'peligro' : 'primario'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
        onCancelar={() => setRolEstado(null)}
      >
        {rolEstado?.activo
          ? 'Las personas con este rol no podrán iniciar sesión mientras esté desactivado. Su historial se conserva.'
          : 'Las personas con este rol podrán volver a iniciar sesión con los permisos que tenga asignados.'}
      </ConfirmDialog>
    </>
  );
}
