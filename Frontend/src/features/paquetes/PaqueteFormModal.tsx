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
  useActualizarPaquete,
  useCrearPaquete,
  useEliminarImagenPaquete,
  useSubirImagenPaquete,
} from '../../hooks/usePaquetes';
import { useServiciosActivos } from '../../hooks/useServicios';
import { useToast } from '../../hooks/useToast';
import {
  paqueteSchema,
  type PaqueteFormularioEntrada,
  type PaqueteFormularioSalida,
} from '../../schemas/paquetes.schema';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Paquete } from '../../types/paquetes.types';
import type { Servicio } from '../../types/servicios.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { ayudaPrecio, leerPrecio } from '../../utils/moneda';
import { ResumenAhorro } from './ResumenAhorro';
import { SelectorServicios } from './SelectorServicios';

const CAMPOS = ['nombre', 'descripcion', 'precio', 'duracionMinutos', 'activo', 'visiblePublico', 'servicioIds'] as const;

const VACIO: PaqueteFormularioEntrada = {
  nombre: '',
  descripcion: '',
  precio: '',
  duracionMinutos: '',
  activo: true,
  visiblePublico: true,
  servicioIds: [],
};

const LONGITUD_DESCRIPCION = 1000;

function imagenInicial(paquete: Paquete | null): ImagenFormulario {
  return paquete?.imagenUrl ? { tipo: 'actual', url: paquete.imagenUrl } : { tipo: 'ninguna' };
}

// Servicios activos más los inactivos que el paquete ya tenía, para poder quitarlos.
function construirOpciones(activos: Servicio[], paquete: Paquete | null): Servicio[] {
  const idsActivos = new Set(activos.map((servicio) => servicio.id));
  const inactivos = (paquete?.servicios ?? []).filter((servicio) => !servicio.activo && !idsActivos.has(servicio.id));
  return [...inactivos, ...activos];
}

interface PaqueteFormModalProps {
  abierto: boolean;
  // null = crear; un paquete = editarlo.
  paquete: Paquete | null;
  onCerrar: () => void;
}

export function PaqueteFormModal({ abierto, paquete, onCerrar }: PaqueteFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearPaquete();
  const actualizar = useActualizarPaquete();
  const subirImagen = useSubirImagenPaquete();
  const eliminarImagen = useEliminarImagenPaquete();
  const serviciosActivos = useServiciosActivos(abierto);
  const [imagen, setImagen] = useState<ImagenFormulario>(imagenInicial(paquete));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PaqueteFormularioEntrada, unknown, PaqueteFormularioSalida>({
    resolver: zodResolver(paqueteSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(
      paquete
        ? {
            nombre: paquete.nombre,
            descripcion: paquete.descripcion ?? '',
            precio: String(paquete.precio),
            duracionMinutos: paquete.duracionMinutos === null ? '' : String(paquete.duracionMinutos),
            activo: paquete.activo,
            visiblePublico: paquete.visiblePublico,
            servicioIds: paquete.servicios.map((servicio) => servicio.id),
          }
        : VACIO,
    );
    setImagen(imagenInicial(paquete));
  }, [abierto, paquete, reset]);

  const nombre = watch('nombre');
  const descripcion = watch('descripcion');
  const precio = watch('precio');
  const servicioIds = watch('servicioIds');

  const opciones = construirOpciones(serviciosActivos.data ?? [], paquete);
  const elegidos = opciones.filter((servicio) => servicioIds.includes(servicio.id));
  const duracionSumada = elegidos.reduce((suma, servicio) => suma + servicio.duracionMinutos, 0);
  const sumaIndividual = elegidos.reduce((centavos, servicio) => centavos + Math.round(servicio.precio * 100), 0) / 100;

  // Aplica el cambio de imagen después de guardar los datos. Si falla, los datos ya quedaron guardados.
  async function guardarImagen(guardado: Paquete): Promise<void> {
    try {
      if (imagen.tipo === 'nueva') {
        await subirImagen.mutateAsync({ id: guardado.id, imagen: imagen.archivo });
      } else if (imagen.tipo === 'ninguna' && guardado.imagenUrl !== null) {
        await eliminarImagen.mutateAsync(guardado.id);
      }
    } catch (error: unknown) {
      toast.error(`El paquete se guardó, pero la imagen no se pudo actualizar: ${extraerMensajeError(error)}`);
    }
  }

  const enviar = handleSubmit(async (datos) => {
    const inactivos = elegidos.filter((servicio) => !servicio.activo);
    if (inactivos.length > 0) {
      setError('servicioIds', {
        message: `Quita los servicios inactivos: ${inactivos.map((servicio) => servicio.nombre).join(', ')}`,
      });
      return;
    }

    let guardado: Paquete;
    try {
      guardado = paquete ? await actualizar.mutateAsync({ id: paquete.id, datos }) : await crear.mutateAsync(datos);
    } catch (error: unknown) {
      if (extraerCodigoError(error) === 'NOMBRE_DUPLICADO') {
        setError('nombre', { message: extraerMensajeError(error) }, { shouldFocus: true });
        return;
      }
      aplicarErroresServidor(error, CAMPOS, setError);
      return;
    }

    await guardarImagen(guardado);
    toast.exito(paquete ? 'Paquete actualizado' : 'Paquete creado');
    onCerrar();
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={paquete ? 'Editar paquete' : 'Nuevo paquete'}
      descripcion={paquete ? paquete.nombre : 'Combina varios servicios y define un precio especial.'}
      bloqueado={isSubmitting}
      tamano="lg"
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting} disabled={!serviciosActivos.isSuccess}>
            {paquete ? 'Guardar cambios' : 'Crear paquete'}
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

        <Controller
          control={control}
          name="servicioIds"
          render={({ field }) => (
            <SelectorServicios
              opciones={opciones}
              seleccionados={field.value}
              onCambiar={field.onChange}
              cargando={serviciosActivos.isPending}
              errorCarga={serviciosActivos.isError ? extraerMensajeError(serviciosActivos.error) : null}
              onReintentar={() => void serviciosActivos.refetch()}
              error={errors.servicioIds?.message}
              deshabilitado={isSubmitting}
            />
          )}
        />

        <Input
          etiqueta="Precio especial del paquete"
          inputMode="decimal"
          autoComplete="off"
          placeholder="65000"
          className="tabular-nums"
          error={errors.precio?.message}
          ayuda={ayudaPrecio(precio)}
          {...register('precio')}
        />
        <ResumenAhorro cantidad={elegidos.length} sumaIndividual={sumaIndividual} precioPaquete={leerPrecio(precio)} />
        <Input
          etiqueta="Duración (minutos, opcional)"
          inputMode="numeric"
          autoComplete="off"
          placeholder={String(duracionSumada)}
          className="tabular-nums"
          error={errors.duracionMinutos?.message}
          ayuda={`Si lo dejas vacío, se usa la suma de sus servicios: ${duracionSumada} minutos.`}
          {...register('duracionMinutos')}
        />

        <Textarea
          etiqueta="Descripción (opcional)"
          rows={3}
          maxLength={LONGITUD_DESCRIPCION}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          ayuda="Se muestra en la página pública si el paquete es visible."
          {...register('descripcion')}
        />

        <SeccionImagenCatalogo
          valor={imagen}
          onCambiar={setImagen}
          urlGuardada={paquete?.imagenUrl ?? null}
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
                etiqueta="Paquete activo"
                descripcion="Los paquetes inactivos no se pueden usar en nuevas órdenes."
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
                descripcion="Si lo desactivas, solo el equipo verá este paquete en el panel."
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
