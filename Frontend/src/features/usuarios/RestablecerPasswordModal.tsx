import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../hooks/useToast';
import { useRestablecerPassword } from '../../hooks/useUsuarios';
import { restablecerPasswordSchema, type RestablecerPasswordFormulario } from '../../schemas/usuarios.schema';
import { extraerDetallesError, extraerMensajeError } from '../../services/api';
import type { Usuario } from '../../types/auth.types';

interface RestablecerPasswordModalProps {
  usuario: Usuario | null;
  onCerrar: () => void;
}

export function RestablecerPasswordModal({ usuario, onCerrar }: RestablecerPasswordModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const restablecer = useRestablecerPassword();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RestablecerPasswordFormulario>({ resolver: zodResolver(restablecerPasswordSchema) });

  useEffect(() => {
    if (usuario) reset({ password: '', confirmarPassword: '' });
  }, [usuario, reset]);

  const enviar = handleSubmit(async ({ password }) => {
    if (!usuario) return;
    try {
      await restablecer.mutateAsync({ id: usuario.id, datos: { password } });
      toast.exito(`Contraseña restablecida para ${usuario.nombreCompleto}`);
      onCerrar();
    } catch (error: unknown) {
      const detalle = extraerDetallesError(error).find((item) => item.campo === 'password');
      if (detalle) setError('password', { message: detalle.mensaje });
      else setError('root', { message: extraerMensajeError(error) });
    }
  });

  return (
    <Modal
      abierto={usuario !== null}
      onCerrar={onCerrar}
      titulo="Restablecer contraseña"
      descripcion={
        usuario && (
          <>
            Define una contraseña nueva para <span className="font-medium text-texto">{usuario.nombreCompleto}</span>.
            Compártela en persona; la contraseña anterior dejará de funcionar.
          </>
        )
      }
      tamano="sm"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            Restablecer contraseña
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          ayuda="Mínimo 8 caracteres"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          etiqueta="Confirmar contraseña nueva"
          type="password"
          autoComplete="new-password"
          error={errors.confirmarPassword?.message}
          {...register('confirmarPassword')}
        />
      </form>
    </Modal>
  );
}
