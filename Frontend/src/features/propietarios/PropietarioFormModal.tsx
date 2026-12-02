import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../hooks/useToast';
import { useActualizarPropietario, useCrearPropietario } from '../../hooks/usePropietarios';
import {
  propietarioSchema,
  type PropietarioFormularioEntrada,
  type PropietarioFormularioSalida,
} from '../../schemas/propietarios.schema';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Propietario } from '../../types/propietarios.types';
import {
  LONGITUD_MAXIMA_DOCUMENTO,
  LONGITUD_TELEFONO,
  pegarSoloDigitos,
  soloDigitos,
  soloDigitosTelefono,
} from '../../utils/documento';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';

const CAMPOS = ['documento', 'nombreCompleto', 'telefono', 'correo', 'direccion'] as const;

const VACIO: PropietarioFormularioEntrada = {
  documento: '',
  nombreCompleto: '',
  telefono: '',
  correo: '',
  direccion: '',
};

const limpiarDocumento = (valor: string) => soloDigitos(valor, LONGITUD_MAXIMA_DOCUMENTO);

// Quita puntos, espacios, guiones y letras mientras se escribe.
function conSoloDigitos(registro: UseFormRegisterReturn, limpiar: (valor: string) => string): UseFormRegisterReturn {
  return {
    ...registro,
    onChange: (evento) => {
      const campo = (evento as { target: HTMLInputElement }).target;
      campo.value = limpiar(campo.value);
      return registro.onChange(evento);
    },
  };
}

interface PropietarioFormModalProps {
  abierto: boolean;
  // null = agregar; un propietario = editarlo.
  propietario: Propietario | null;
  onCerrar: () => void;
}

export function PropietarioFormModal({ abierto, propietario, onCerrar }: PropietarioFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearPropietario();
  const actualizar = useActualizarPropietario();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<PropietarioFormularioEntrada, unknown, PropietarioFormularioSalida>({
    resolver: zodResolver(propietarioSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(
      propietario
        ? {
            documento: limpiarDocumento(propietario.documento),
            nombreCompleto: propietario.nombreCompleto,
            telefono: soloDigitosTelefono(propietario.telefono),
            correo: propietario.correo ?? '',
            direccion: propietario.direccion ?? '',
          }
        : VACIO,
    );
  }, [abierto, propietario, reset]);

  // Tras el primer intento de envío, revalida al pegar para que el error desaparezca al corregir.
  const opcionesPegado = { shouldDirty: true, shouldValidate: isSubmitted };

  const enviar = handleSubmit(async (datos) => {
    try {
      if (propietario) {
        await actualizar.mutateAsync({ id: propietario.id, datos });
        toast.exito('Propietario actualizado');
      } else {
        await crear.mutateAsync(datos);
        toast.exito('Propietario agregado');
      }
      onCerrar();
    } catch (error: unknown) {
      const codigo = extraerCodigoError(error);
      if (codigo === 'DOCUMENTO_DUPLICADO' || codigo === 'REGISTRO_DUPLICADO') {
        setError('documento', { message: extraerMensajeError(error) }, { shouldFocus: true });
        return;
      }
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={propietario ? 'Editar propietario' : 'Agregar propietario'}
      descripcion={
        propietario ? propietario.nombreCompleto : 'Registra al cliente con su documento para encontrarlo rápido.'
      }
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {propietario ? 'Guardar cambios' : 'Agregar propietario'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Documento de identidad"
          inputMode="numeric"
          maxLength={LONGITUD_MAXIMA_DOCUMENTO}
          autoComplete="off"
          error={errors.documento?.message}
          ayuda="Entre 6 y 10 dígitos, sin puntos ni espacios. Se usa para buscar al cliente y en la fidelización."
          onPaste={(evento) =>
            pegarSoloDigitos(evento, limpiarDocumento, (valor) => setValue('documento', valor, opcionesPegado))
          }
          {...conSoloDigitos(register('documento'), limpiarDocumento)}
        />
        <Input
          etiqueta="Nombre completo"
          autoComplete="off"
          error={errors.nombreCompleto?.message}
          {...register('nombreCompleto')}
        />
        <Input
          etiqueta="Teléfono"
          type="tel"
          inputMode="numeric"
          maxLength={LONGITUD_TELEFONO}
          autoComplete="off"
          error={errors.telefono?.message}
          ayuda="Celular de 10 dígitos."
          onPaste={(evento) =>
            pegarSoloDigitos(evento, soloDigitosTelefono, (valor) => setValue('telefono', valor, opcionesPegado))
          }
          {...conSoloDigitos(register('telefono'), soloDigitosTelefono)}
        />
        <Input
          etiqueta="Dirección"
          autoComplete="off"
          maxLength={200}
          error={errors.direccion?.message}
          ayuda="Barrio, calle y número."
          {...register('direccion')}
        />
        <Input
          etiqueta="Correo (opcional)"
          type="email"
          inputMode="email"
          autoComplete="off"
          error={errors.correo?.message}
          {...register('correo')}
        />
      </form>
    </Modal>
  );
}
