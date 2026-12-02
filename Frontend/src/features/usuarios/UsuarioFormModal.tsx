import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm, type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select, type OpcionSelect } from '../../components/ui/Select';
import { useToast } from '../../hooks/useToast';
import { useActualizarUsuario, useCrearUsuario } from '../../hooks/useUsuarios';
import {
  crearUsuarioSchema,
  editarUsuarioSchema,
  type CrearUsuarioFormulario,
  type EditarUsuarioFormulario,
} from '../../schemas/usuarios.schema';
import { extraerCodigoError, extraerDetallesError, extraerMensajeError } from '../../services/api';
import type { Usuario } from '../../types/auth.types';

// Lleva los errores de validación del Backend a cada campo; si no hay campo, al error general.
function aplicarErroresServidor<T extends FieldValues>(
  error: unknown,
  campos: readonly Path<T>[],
  setError: UseFormSetError<T>,
): void {
  // El correo es el único campo único del usuario: un registro duplicado siempre se refiere a él.
  if (extraerCodigoError(error) === 'REGISTRO_DUPLICADO') {
    setError('correo' as Path<T>, { message: 'Ya existe un usuario con ese correo' });
    return;
  }
  const detalles = extraerDetallesError(error).filter((detalle) =>
    (campos as readonly string[]).includes(detalle.campo),
  );
  detalles.forEach((detalle) => setError(detalle.campo as Path<T>, { message: detalle.mensaje }));
  if (detalles.length === 0) {
    setError('root', { message: extraerMensajeError(error) });
  }
}

interface CrearUsuarioModalProps {
  abierto: boolean;
  opcionesRol: OpcionSelect[];
  // Mensaje de ayuda del selector mientras los roles cargan o si fallaron.
  avisoRoles?: string;
  onCerrar: () => void;
}

export function CrearUsuarioModal({ abierto, opcionesRol, avisoRoles, onCerrar }: CrearUsuarioModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearUsuario();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CrearUsuarioFormulario>({ resolver: zodResolver(crearUsuarioSchema) });

  useEffect(() => {
    if (abierto) reset({ nombreCompleto: '', correo: '', password: '', confirmarPassword: '' });
  }, [abierto, reset]);

  const enviar = handleSubmit(async ({ confirmarPassword: _confirmacion, ...datos }) => {
    try {
      await crear.mutateAsync(datos);
      toast.exito('Usuario creado');
      onCerrar();
    } catch (error: unknown) {
      aplicarErroresServidor(error, ['nombreCompleto', 'correo', 'rolId', 'password'], setError);
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Crear usuario"
      descripcion="La persona entrará al panel con este correo y la contraseña que definas aquí."
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            Crear usuario
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Nombre completo"
          autoComplete="off"
          error={errors.nombreCompleto?.message}
          {...register('nombreCompleto')}
        />
        <Input
          etiqueta="Correo"
          type="email"
          inputMode="email"
          autoComplete="off"
          error={errors.correo?.message}
          {...register('correo')}
        />
        <Select
          etiqueta="Rol"
          placeholder={opcionesRol.length > 0 || avisoRoles ? 'Selecciona un rol' : 'No hay roles que puedas asignar'}
          opciones={opcionesRol}
          error={errors.rolId?.message}
          ayuda={avisoRoles}
          {...register('rolId', { valueAsNumber: true })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            etiqueta="Contraseña"
            type="password"
            autoComplete="new-password"
            ayuda="Mínimo 8 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            etiqueta="Confirmar contraseña"
            type="password"
            autoComplete="new-password"
            error={errors.confirmarPassword?.message}
            {...register('confirmarPassword')}
          />
        </div>
      </form>
    </Modal>
  );
}

interface EditarUsuarioModalProps {
  usuario: Usuario | null;
  opcionesRol: OpcionSelect[];
  avisoRoles?: string;
  esUsuarioActual: boolean;
  onCerrar: () => void;
}

export function EditarUsuarioModal({
  usuario,
  opcionesRol,
  avisoRoles,
  esUsuarioActual,
  onCerrar,
}: EditarUsuarioModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const actualizar = useActualizarUsuario();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EditarUsuarioFormulario>({ resolver: zodResolver(editarUsuarioSchema) });

  useEffect(() => {
    if (usuario) {
      reset({ nombreCompleto: usuario.nombreCompleto, correo: usuario.correo, rolId: usuario.rol.id });
    }
  }, [usuario, reset]);

  const enviar = handleSubmit(async ({ rolId, ...resto }) => {
    if (!usuario) return;
    // El rol solo se envía si cambió: así editar nombre o correo no revalida un rol que ya tiene.
    const datos = rolId === usuario.rol.id ? resto : { ...resto, rolId };
    try {
      await actualizar.mutateAsync({ id: usuario.id, datos });
      toast.exito('Cambios del usuario guardados');
      onCerrar();
    } catch (error: unknown) {
      aplicarErroresServidor(error, ['nombreCompleto', 'correo', 'rolId'], setError);
    }
  });

  return (
    <Modal
      abierto={usuario !== null}
      onCerrar={onCerrar}
      titulo="Editar usuario"
      descripcion={usuario?.nombreCompleto}
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            Guardar cambios
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Nombre completo"
          autoComplete="off"
          error={errors.nombreCompleto?.message}
          {...register('nombreCompleto')}
        />
        <Input
          etiqueta="Correo"
          type="email"
          inputMode="email"
          autoComplete="off"
          error={errors.correo?.message}
          {...register('correo')}
        />
        <Select
          etiqueta="Rol"
          opciones={opcionesRol}
          error={errors.rolId?.message}
          ayuda={
            avisoRoles ??
            (esUsuarioActual ? 'Si cambias tu propio rol, el menú se actualizará con sus permisos.' : undefined)
          }
          {...register('rolId', { valueAsNumber: true })}
        />
      </form>
    </Modal>
  );
}
