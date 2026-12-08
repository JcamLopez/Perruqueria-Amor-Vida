import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { SeccionImagenCatalogo, type ImagenFormulario } from '../../components/SeccionImagenCatalogo';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import {
  useActualizarServicio,
  useCrearServicio,
  useEliminarImagenServicio,
  useSubirImagenServicio,
} from '../../hooks/useServicios';
import { useToast } from '../../hooks/useToast';
import {
  servicioSchema,
  type ServicioFormularioEntrada,
  type ServicioFormularioSalida,
} from '../../schemas/servicios.schema';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Servicio } from '../../types/servicios.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { ayudaPrecio } from '../../utils/moneda';

const CAMPOS = ['nombre', 'descripcion', 'precio', 'duracionMinutos', 'activo', 'visiblePublico'] as const;

const VACIO: ServicioFormularioEntrada = {
  nombre: '',
  descripcion: '',
  precio: '',
  duracionMinutos: '60',
  activo: true,
  visiblePublico: true,
};

const LONGITUD_DESCRIPCION = 1000;

function imagenInicial(servicio: Servicio | null): ImagenFormulario {
  return servicio?.imagenUrl ? { tipo: 'actual', url: servicio.imagenUrl } : { tipo: 'ninguna' };
}

interface ServicioFormModalProps {
  abierto: boolean;
  // null = crear; un servicio = editarlo.
  servicio: Servicio | null;
  onCerrar: () => void;
}

export function ServicioFormModal({ abierto, servicio, onCerrar }: ServicioFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearServicio();
  const actualizar = useActualizarServicio();
  const subirImagen = useSubirImagenServicio();
  const eliminarImagen = useEliminarImagenServicio();
  const [imagen, setImagen] = useState<ImagenFormulario>(imagenInicial(servicio));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ServicioFormularioEntrada, unknown, ServicioFormularioSalida>({
    resolver: zodResolver(servicioSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(
      servicio
        ? {
            nombre: servicio.nombre,
            descripcion: servicio.descripcion ?? '',
            precio: String(servicio.precio),
            duracionMinutos: String(servicio.duracionMinutos),
            activo: servicio.activo,
            visiblePublico: servicio.visiblePublico,
          }
        : VACIO,
    );
    setImagen(imagenInicial(servicio));
  }, [abierto, servicio, reset]);

  // Aplica el cambio de imagen después de guardar los datos. Si falla, los datos ya quedaron guardados.
  async function guardarImagen(guardado: Servicio): Promise<void> {
    try {
      if (imagen.tipo === 'nueva') {
        await subirImagen.mutateAsync({ id: guardado.id, imagen: imagen.archivo });
      } else if (imagen.tipo === 'ninguna' && guardado.imagenUrl !== null) {
        await eliminarImagen.mutateAsync(guardado.id);
      }
    } catch (error: unknown) {
      toast.error(`El servicio se guardó, pero la imagen no se pudo actualizar: ${extraerMensajeError(error)}`);
    }
  }

  const enviar = handleSubmit(async (datos) => {
    let guardado: Servicio;
    try {
      guardado = servicio
        ? await actualizar.mutateAsync({ id: servicio.id, datos })
        : await crear.mutateAsync(datos);
    } catch (error: unknown) {
      const codigo = extraerCodigoError(error);
      if (codigo === 'NOMBRE_DUPLICADO') {
        setError('nombre', { message: extraerMensajeError(error) }, { shouldFocus: true });
        return;
      }
      aplicarErroresServidor(error, CAMPOS, setError);
      return;
    }

    await guardarImagen(guardado);
    toast.exito(servicio ? 'Servicio actualizado' : 'Servicio creado');
    onCerrar();
  });

  const nombre = watch('nombre');
  const descripcion = watch('descripcion');
  const precio = watch('precio');

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={servicio ? 'Editar servicio' : 'Nuevo servicio'}
      descripcion={servicio ? servicio.nombre : 'Agrega un servicio al catálogo con su precio y, si quieres, una imagen.'}
      bloqueado={isSubmitting}
      tamano="lg"
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {servicio ? 'Guardar cambios' : 'Crear servicio'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Nombre"
          autoComplete="off"
          maxLength={100}
          error={errors.nombre?.message}
          {...register('nombre')}
        />
        <Input
          etiqueta="Precio"
          inputMode="decimal"
          autoComplete="off"
          placeholder="35000"
          className="tabular-nums"
          error={errors.precio?.message}
          ayuda={ayudaPrecio(precio)}
          {...register('precio')}
        />
        <Input
          etiqueta="Duración (minutos)"
          inputMode="numeric"
          autoComplete="off"
          placeholder="60"
          className="tabular-nums"
          error={errors.duracionMinutos?.message}
          ayuda="Referencia interna; no limita las solicitudes de cita."
          {...register('duracionMinutos')}
        />
        <Textarea
          etiqueta="Descripción (opcional)"
          rows={3}
          maxLength={LONGITUD_DESCRIPCION}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          ayuda="Se muestra en la página pública si el servicio es visible."
          {...register('descripcion')}
        />

        <SeccionImagenCatalogo
          valor={imagen}
          onCambiar={setImagen}
          urlGuardada={servicio?.imagenUrl ?? null}
          nombreElemento={nombre}
          deshabilitado={isSubmitting}
        />

        <div className="flex flex-col divide-y divide-borde rounded-control border border-borde px-4 py-1">
          <Controller
            control={control}
            name="activo"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Servicio activo"
                descripcion="Los servicios inactivos no se pueden usar en nuevas órdenes ni paquetes."
                activado={field.value}
                onCambiar={field.onChange}
                deshabilitado={isSubmitting}
              />
            )}
          />
          <Controller
            control={control}
            name="visiblePublico"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Mostrar en la página pública"
                descripcion="Si lo desactivas, solo el equipo verá este servicio en el panel."
                activado={field.value}
                onCambiar={field.onChange}
                deshabilitado={isSubmitting}
              />
            )}
          />
        </div>
      </form>
    </Modal>
  );
}
