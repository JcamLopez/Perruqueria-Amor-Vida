import { CalendarClock, KeyRound, Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { AvatarProfesional } from '../../features/publico/AgendaProfesional';
import { HorarioTrabajadorModal } from '../../features/trabajadores/HorarioTrabajadorModal';
import { resumenHorario } from '../../features/trabajadores/textosTrabajadores';
import { TrabajadorFormModal } from '../../features/trabajadores/TrabajadorFormModal';
import { RestablecerPasswordModal } from '../../features/usuarios/RestablecerPasswordModal';
import { construirOpcionesRol } from '../../features/usuarios/rolesAsignables';
import { useAuth } from '../../hooks/useAuth';
import { useRoles } from '../../hooks/useRoles';
import { useCambiarEstadoTrabajador, useTrabajadores } from '../../hooks/useTrabajadores';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Usuario } from '../../types/auth.types';
import type { Trabajador } from '../../types/trabajadores.types';
import { cn } from '../../utils/cn';

function TarjetaTrabajador({
  trabajador,
  onEditar,
  onHorario,
  onPassword,
  onEstado,
}: {
  trabajador: Trabajador;
  onEditar: () => void;
  onHorario: () => void;
  onPassword: () => void;
  onEstado: () => void;
}) {
  const activo = trabajador.usuario.activo;
  const horario = resumenHorario(trabajador.horarios);
  return (
    <Card className={cn('flex h-full flex-col gap-4 p-4 sm:p-5', !activo && 'opacity-80')}>
      <div className="flex items-start gap-3">
        <AvatarProfesional nombre={trabajador.nombrePublico} fotoUrl={trabajador.fotoUrl} className="size-14 text-lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-lg font-bold break-words text-texto">{trabajador.nombrePublico}</p>
          <p className="text-sm break-words text-texto-suave">{trabajador.especialidad ?? 'Sin especialidad'}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge tono={activo ? 'exito' : 'neutro'}>{activo ? 'Activo' : 'Inactivo'}</Badge>
            <Badge tono={trabajador.atiendeCitas ? 'marca' : 'neutro'}>
              {trabajador.atiendeCitas ? 'Atiende citas' : 'No atiende citas'}
            </Badge>
          </div>
        </div>
      </div>
      <dl className="grid gap-2 text-sm">
        <div className="flex flex-col">
          <dt className="text-xs text-texto-suave">Cuenta</dt>
          <dd className="break-words text-texto">
            {trabajador.usuario.nombreCompleto} · {trabajador.usuario.correo}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-texto-suave">Rol · Documento · Teléfono</dt>
          <dd className="break-words text-texto tabular-nums">
            {trabajador.usuario.rol.nombre} · {trabajador.documento} · {trabajador.telefono}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-texto-suave">Horario</dt>
          <dd className="text-texto tabular-nums">
            {horario.length > 0 ? (
              <ul>
                {horario.map((linea) => (
                  <li key={linea}>{linea}</li>
                ))}
              </ul>
            ) : (
              <span className="text-peligro">Sin horario: no recibe citas en línea</span>
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-auto flex flex-wrap gap-2 border-t border-borde pt-3">
        <Button tamano="sm" variante="secundario" icono={<Pencil aria-hidden className="size-4" />} onClick={onEditar}>
          Editar
        </Button>
        <Button tamano="sm" variante="secundario" icono={<CalendarClock aria-hidden className="size-4" />} onClick={onHorario}>
          Horario
        </Button>
        <Button tamano="sm" variante="fantasma" icono={<KeyRound aria-hidden className="size-4" />} onClick={onPassword}>
          Contraseña
        </Button>
        <Button
          tamano="sm"
          variante="fantasma"
          icono={<Power aria-hidden className="size-4" />}
          onClick={onEstado}
          className={activo ? 'text-peligro hover:bg-peligro-50 hover:text-peligro' : undefined}
        >
          {activo ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    </Card>
  );
}

export function TrabajadoresPage() {
  const toast = useToast();
  const { usuario: usuarioActual, tienePermiso } = useAuth();
  const trabajadores = useTrabajadores();
  const roles = useRoles();
  const cambiarEstado = useCambiarEstadoTrabajador();

  // Se guardan ids y se leen de la lista fresca (p. ej. la foto recién subida).
  const [formulario, setFormulario] = useState<{ id: number | null } | null>(null);
  const [horarioId, setHorarioId] = useState<number | null>(null);
  const [password, setPassword] = useState<Usuario | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Trabajador | null>(null);

  const lista = trabajadores.data ?? [];
  const buscar = (id: number | null) => lista.find((trabajador) => trabajador.id === id) ?? null;
  const editando = buscar(formulario?.id ?? null);
  const actor = { esSistema: usuarioActual?.rol.esSistema ?? false, tienePermiso };
  const opcionesRol = construirOpcionesRol(roles.data ?? [], actor, editando?.usuario.rol);
  const avisoRoles = roles.isError ? `No se pudieron cargar los roles: ${extraerMensajeError(roles.error)}` : undefined;

  async function confirmarCambioEstado() {
    if (!cambiandoEstado) return;
    const activar = !cambiandoEstado.usuario.activo;
    try {
      await cambiarEstado.mutateAsync({ id: cambiandoEstado.id, activo: activar });
      toast.exito(activar ? 'Trabajador activado' : 'Trabajador desactivado');
      setCambiandoEstado(null);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <>
      <MetaPrivada titulo="Equipo" />
      <EncabezadoPagina
        titulo="Equipo"
        descripcion="Trabajadores, su perfil para la agenda en línea y su horario semanal."
        accion={
          <Button icono={<Plus aria-hidden className="size-4" />} onClick={() => setFormulario({ id: null })} className="w-full sm:w-auto">
            Agregar trabajador
          </Button>
        }
      />

      <EstadoConsulta
        cargando={trabajadores.isPending}
        error={trabajadores.isError ? extraerMensajeError(trabajadores.error) : null}
        vacio={lista.length === 0}
        textoCargando="Cargando equipo"
        mensajeVacio="Aún no hay trabajadores. Mientras tanto, /agendar recibe solicitudes sin profesional asignado."
        onReintentar={() => void trabajadores.refetch()}
      >
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((trabajador) => (
            <li key={trabajador.id}>
              <TarjetaTrabajador
                trabajador={trabajador}
                onEditar={() => setFormulario({ id: trabajador.id })}
                onHorario={() => setHorarioId(trabajador.id)}
                onPassword={() => setPassword(trabajador.usuario)}
                onEstado={() => setCambiandoEstado(trabajador)}
              />
            </li>
          ))}
        </ul>
      </EstadoConsulta>

      <TrabajadorFormModal
        abierto={formulario !== null}
        trabajador={editando}
        opcionesRol={opcionesRol}
        avisoRoles={avisoRoles}
        onCerrar={() => setFormulario(null)}
        onCreado={(creado) => {
          setFormulario(null);
          setHorarioId(creado.id);
        }}
      />
      <HorarioTrabajadorModal trabajador={buscar(horarioId)} onCerrar={() => setHorarioId(null)} />
      <RestablecerPasswordModal usuario={password} onCerrar={() => setPassword(null)} />
      <ConfirmDialog
        abierto={cambiandoEstado !== null}
        titulo={
          cambiandoEstado?.usuario.activo
            ? `¿Desactivar a ${cambiandoEstado.nombrePublico}?`
            : `¿Activar a ${cambiandoEstado?.nombrePublico ?? ''}?`
        }
        textoConfirmar={cambiandoEstado?.usuario.activo ? 'Desactivar' : 'Activar'}
        variante={cambiandoEstado?.usuario.activo ? 'peligro' : 'primario'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarCambioEstado()}
        onCancelar={() => setCambiandoEstado(null)}
      >
        {cambiandoEstado?.usuario.activo
          ? 'No podrá iniciar sesión y dejará de aparecer en la agenda en línea. Sus citas e historial se conservan.'
          : 'Podrá volver a iniciar sesión y, si atiende citas, aparecerá de nuevo en la agenda.'}
      </ConfirmDialog>
    </>
  );
}
