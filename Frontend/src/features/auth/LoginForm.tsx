import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { loginSchema, type LoginFormulario } from '../../schemas/auth.schema';
import { extraerMensajeError } from '../../services/api';

interface LoginFormProps {
  onExito: () => void;
}

export function LoginForm({ onExito }: LoginFormProps) {
  const { login, avisoSesion } = useAuth();
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormulario>({
    resolver: zodResolver(loginSchema),
    defaultValues: { correo: '', password: '' },
  });

  const enviar = handleSubmit(async (datos) => {
    setErrorServidor(null);
    try {
      await login(datos);
      onExito();
    } catch (error: unknown) {
      setErrorServidor(extraerMensajeError(error));
    }
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      {errorServidor ? (
        <Alert tono="error">{errorServidor}</Alert>
      ) : (
        avisoSesion && <Alert tono="info">{avisoSesion}</Alert>
      )}

      <Input
        etiqueta="Correo"
        type="email"
        autoComplete="username"
        inputMode="email"
        placeholder="tu@correo.com"
        error={errors.correo?.message}
        {...register('correo')}
      />
      <Input
        etiqueta="Contraseña"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />

      <Button type="submit" anchoCompleto cargando={isSubmitting} className="mt-1">
        Iniciar sesión
      </Button>
    </form>
  );
}
