import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { useActualizarCategoria, useCrearCategoria } from '../../hooks/useCategorias';
import { useToast } from '../../hooks/useToast';
import {
  categoriaSchema,
  type CategoriaFormularioEntrada,
  type CategoriaFormularioSalida,
} from '../../schemas/inventario.schema';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Categoria } from '../../types/inventario.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';

const VACIO: CategoriaFormularioEntrada = { nombre: '', descripcion: '' };

interface CategoriaFormModalProps {
  abierto: boolean;
  // null = crear; una categoría = editarla.
  categoria: Categoria | null;
  onCerrar: () => void;
}

export function CategoriaFormModal({ abierto, categoria, onCerrar }: CategoriaFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearCategoria();
  const actualizar = useActualizarCategoria();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CategoriaFormularioEntrada, unknown, CategoriaFormularioSalida>({
    resolver: zodResolver(categoriaSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (abierto) reset(categoria ? { nombre: categoria.nombre, descripcion: categoria.descripcion ?? '' } : VACIO);
  }, [abierto, categoria, reset]);

  const enviar = handleSubmit(async (datos) => {
    try {
      if (categoria) await actualizar.mutateAsync({ id: categoria.id, datos });
      else await crear.mutateAsync(datos);
      toast.exito(categoria ? 'Categoría actualizada' : 'Categoría creada');
      onCerrar();
    } catch (error: unknown) {
      if (extraerCodigoError(error) === 'NOMBRE_DUPLICADO') {
        setError('nombre', { message: extraerMensajeError(error) }, { shouldFocus: true });
        return;
      }
      aplicarErroresServidor(error, ['nombre', 'descripcion'], setError);
    }
  });

  const descripcion = watch('descripcion');

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={categoria ? 'Editar categoría' : 'Nueva categoría'}
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {categoria ? 'Guardar cambios' : 'Crear categoría'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input etiqueta="Nombre" autoComplete="off" maxLength={80} error={errors.nombre?.message} {...register('nombre')} />
        <Textarea
          etiqueta="Descripción (opcional)"
          rows={3}
          maxLength={255}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          {...register('descripcion')}
        />
      </form>
    </Modal>
  );
}
