import { Plus } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RestablecerPasswordModal } from '../../features/usuarios/RestablecerPasswordModal';
import { CrearUsuarioModal, EditarUsuarioModal } from '../../features/usuarios/UsuarioFormModal';
import { construirOpcionesRol } from '../../features/usuarios/rolesAsignables';
import { UsuariosTabla } from '../../features/usuarios/UsuariosTabla';
import { useAuth } from '../../hooks/useAuth';
import { useRoles } from '../../hooks/useRoles';
import { useToast } from '../../hooks/useToast';
import { useCambiarEstadoUsuario, useUsuarios } from '../../hooks/useUsuarios';
import { extraerMensajeError } from '../../services/api';
import type { RolResumen, Usuario } from '../../types/auth.types';

export function UsuariosPage() {
  const toast = useToast();
  const { usuario: usuarioActual, tienePermiso } = useAuth();
  const usuarios = useUsuarios();
  // GET /api/roles es accesible con usuarios.gestionar, requisito de esta página.
  const roles = useRoles();
  const cambiarEstado = useCambiarEstadoUsuario();

  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [restableciendo, setRestableciendo] = useState<Usuario | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Usuario | null>(null);

  const actor = { esSistema: usuarioActual?.rol.esSistema ?? false, tienePermiso };

  // Solo roles activos que la persona autenticada puede asignar; el Backend vuelve a validarlo.
  function opcionesRol(rolActual?: RolResumen) {
    return construirOpcionesRol(roles.data ?? [], actor, rolActual);
  }

  const avisoRoles = roles.isPending
    ? 'Cargando roles…'
    : roles.isError
      ? `No se pudieron cargar los roles: ${extraerMensajeError(roles.error)}`
      : undefined;

  async function confirmarCambioEstado() {
    if (!cambiandoEstado) return;
    const activar = !cambiandoEstado.activo;
    try {
      await cambiarEstado.mutateAsync({ id: cambiandoEstado.id, activo: activar });
      toast.exito(activar ? 'Usuario activado' : 'Usuario desactivado');
      setCambiandoEstado(null);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  const esPropioCambio = cambiandoEstado !== null && cambiandoEstado.id === usuarioActual?.id;

  return (
    <>
      <MetaPrivada titulo="Usuarios" />
      <EncabezadoPagina
        titulo="Usuarios"
        descripcion="Cuentas del personal que usa el panel. Desactiva una cuenta en lugar de borrarla para conservar su historial."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setCreando(true)}
            className="w-full sm:w-auto"
          >
            Crear usuario
          </Button>
        }
      />

      <EstadoConsulta
        cargando={usuarios.isPending}
        error={usuarios.isError ? extraerMensajeError(usuarios.error) : null}
        vacio={(usuarios.data?.length ?? 0) === 0}
        textoCargando="Cargando usuarios"
        mensajeVacio="Aún no hay usuarios. Crea la primera cuenta para tu equipo."
        onReintentar={() => void usuarios.refetch()}
      >
        <UsuariosTabla
          usuarios={usuarios.data ?? []}
          idUsuarioActual={usuarioActual?.id ?? null}
          onEditar={setEditando}
          onCambiarEstado={setCambiandoEstado}
          onRestablecerPassword={setRestableciendo}
        />
      </EstadoConsulta>

      <CrearUsuarioModal
        abierto={creando}
        opcionesRol={opcionesRol()}
        avisoRoles={avisoRoles}
        onCerrar={() => setCreando(false)}
      />
      <EditarUsuarioModal
        usuario={editando}
        opcionesRol={opcionesRol(editando?.rol)}
        avisoRoles={avisoRoles}
        esUsuarioActual={editando !== null && editando.id === usuarioActual?.id}
        onCerrar={() => setEditando(null)}
      />
      <RestablecerPasswordModal usuario={restableciendo} onCerrar={() => setRestableciendo(null)} />

      <ConfirmDialog
        abierto={cambiandoEstado !== null}
        titulo={
          cambiandoEstado?.activo
            ? `¿Desactivar a ${cambiandoEstado.nombreCompleto}?`
            : `¿Activar a ${cambiandoEstado?.nombreCompleto ?? ''}?`
        }
        textoConfirmar={cambiandoEstado?.activo ? 'Desactivar usuario' : 'Activar usuario'}
        variante={cambiandoEstado?.activo ? 'peligro' : 'primario'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
        onCancelar={() => setCambiandoEstado(null)}
      >
        {cambiandoEstado?.activo
          ? esPropioCambio
            ? 'Esta es tu propia cuenta: tu sesión se cerrará de inmediato y no podrás volver a entrar hasta que otro administrador la active.'
            : 'No podrá iniciar sesión mientras su cuenta esté desactivada. Sus ventas y órdenes se conservan en el historial.'
          : 'Podrá volver a iniciar sesión con su correo y contraseña actuales.'}
      </ConfirmDialog>
    </>
  );
}
