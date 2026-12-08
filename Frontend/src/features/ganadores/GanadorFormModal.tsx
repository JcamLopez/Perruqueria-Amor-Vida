import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { GestorImagenPublica } from '../../components/GestorImagenPublica';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { PERMISOS } from '../../config/permisos';
import { useCampanas } from '../../hooks/useFidelizacion';
import {
  useActualizarGanador,
  useCrearGanador,
  useEliminarFotoGanador,
  useGanadores,
  useSubirFotoGanador,
} from '../../hooks/useGanadores';
import { useAlgunPermiso } from '../../hooks/usePermiso';
import { useToast } from '../../hooks/useToast';
import {
  crearEsquemaGanador,
  type GanadorFormularioEntrada,
  type GanadorFormularioSalida,
} from '../../schemas/ganadores.schema';
import type { Periodicidad } from '../../types/fidelizacion.types';
import type { CategoriaGanador, Ganador } from '../../types/ganadores.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { hoyCalendario } from '../../utils/fechas';
import { INSIGNIA_GANADOR } from '../../utils/ganadores';

const CAMPOS = [
  'nombreGanador',
  'nombreMascota',
  'premio',
  'categoriaPeriodo',
  'etiquetaPeriodo',
  'campanaId',
  'mensaje',
  'fechaEntrega',
  'visibleHasta',
  'autorizacionCliente',
] as const;

const CATEGORIA_POR_PERIODICIDAD: Readonly<Record<Periodicidad, CategoriaGanador>> = {
  DIA: 'RETO',
  SEMANA: 'SEMANAL',
  MES: 'MENSUAL',
  ANIO: 'ANUAL',
  RANGO: 'RETO',
  HISTORICO: 'RETO',
};

const OPCIONES_CATEGORIA = Object.entries(INSIGNIA_GANADOR).map(([valor, etiqueta]) => ({ valor, etiqueta }));

const valoresVacios = (): GanadorFormularioEntrada => ({
  nombreGanador: '',
  nombreMascota: '',
  premio: '',
  categoriaPeriodo: 'MENSUAL',
  etiquetaPeriodo: '',
  campanaId: '',
  mensaje: '',
  fechaEntrega: hoyCalendario(),
  visiblePublico: true,
  visibleHasta: '',
  autorizacionCliente: false,
});

const aFormulario = (ganador: Ganador): GanadorFormularioEntrada => ({
  nombreGanador: ganador.nombreGanador,
  nombreMascota: ganador.nombreMascota ?? '',
  premio: ganador.premio,
  categoriaPeriodo: ganador.categoriaPeriodo,
  etiquetaPeriodo: ganador.etiquetaPeriodo ?? '',
  campanaId: ganador.campanaId ? String(ganador.campanaId) : '',
  mensaje: ganador.mensaje ?? '',
  fechaEntrega: ganador.fechaEntrega,
  visiblePublico: ganador.visiblePublico,
  visibleHasta: ganador.visibleHasta ?? '',
  autorizacionCliente: ganador.autorizacionCliente,
});

interface GanadorFormModalProps {
  abierto: boolean;
  // null = crear; un id = editar esa publicación.
  ganadorId: number | null;
  onCerrar: () => void;
}

export function GanadorFormModal({ abierto, ganadorId, onCerrar }: GanadorFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const ganadores = useGanadores();
  const crear = useCrearGanador();
  const actualizar = useActualizarGanador();
  const subida = useSubirFotoGanador();
  const quitar = useEliminarFotoGanador();
  const puedeVerCampanas = useAlgunPermiso([PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]);
  const campanas = useCampanas({ pagina: 1, porPagina: 50 }, abierto && puedeVerCampanas);
  // Tras crear, el modal sigue abierto en modo edición para cargar la foto.
  const [idActual, setIdActual] = useState<number | null>(ganadorId);
  const ganador = ganadores.data?.find((item) => item.id === idActual) ?? null;
  const editando = ganador !== null;
  const esquema = useMemo(() => crearEsquemaGanador(!editando), [editando]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<GanadorFormularioEntrada, unknown, GanadorFormularioSalida>({
    resolver: zodResolver(esquema),
    defaultValues: valoresVacios(),
  });

  useEffect(() => {
    if (!abierto) return;
    setIdActual(ganadorId);
    const inicial = ganadores.data?.find((item) => item.id === ganadorId);
    reset(inicial ? aFormulario(inicial) : valoresVacios());
    // Solo al abrir: los cambios del listado (p. ej. una foto nueva) no deben borrar lo que se está escribiendo.
  }, [abierto, ganadorId, reset]);

  function elegirCampana(valor: string) {
    setValue('campanaId', valor, { shouldDirty: true });
    const campana = campanas.data?.datos.find((item) => String(item.id) === valor);
    if (!campana) return;
    // Precarga editable a partir de la campaña.
    setValue('premio', campana.recompensa, { shouldDirty: true, shouldValidate: true });
    setValue('categoriaPeriodo', CATEGORIA_POR_PERIODICIDAD[campana.periodicidad], { shouldDirty: true });
  }

  const enviar = handleSubmit(async (datos) => {
    try {
      const { autorizacionCliente, ...cambios } = datos;
      if (ganador) {
        const guardado = await actualizar.mutateAsync({ id: ganador.id, datos: cambios });
        reset(aFormulario(guardado));
        toast.exito('Publicación actualizada');
        onCerrar();
        return;
      }
      const creado = await crear.mutateAsync({ ...cambios, autorizacionCliente });
      reset(aFormulario(creado));
      setIdActual(creado.id);
      toast.exito('Ganador publicado. Puedes agregar una foto.');
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={editando ? 'Editar ganador' : 'Nuevo ganador'}
      descripcion="Se muestra en la sección “Nuestros ganadores” de la página pública."
      tamano="lg"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            {editando && !isDirty ? 'Listo' : 'Cancelar'}
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting} disabled={editando && !isDirty}>
            {editando ? 'Guardar cambios' : 'Publicar ganador'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}

        {puedeVerCampanas && (
          <Select
            etiqueta="Campaña de fidelización (opcional)"
            placeholder="Sin vincular"
            opciones={(campanas.data?.datos ?? []).map((campana) => ({ valor: campana.id, etiqueta: campana.titulo }))}
            value={watch('campanaId')}
            onChange={(evento) => elegirCampana(evento.target.value)}
            ayuda="Al elegirla se completan el premio y el periodo; puedes cambiarlos."
            error={errors.campanaId?.message}
          />
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            etiqueta="Nombre del ganador"
            autoComplete="off"
            maxLength={80}
            placeholder="Ej.: Laura M."
            ayuda="Solo el nombre o con la inicial del apellido."
            error={errors.nombreGanador?.message}
            {...register('nombreGanador')}
          />
          <Input
            etiqueta="Mascota (opcional)"
            autoComplete="off"
            maxLength={60}
            placeholder="Ej.: Lulú"
            error={errors.nombreMascota?.message}
            {...register('nombreMascota')}
          />
        </div>
        <Input
          etiqueta="Premio"
          autoComplete="off"
          maxLength={255}
          placeholder="Ej.: Shampoo orgánico gratis"
          error={errors.premio?.message}
          {...register('premio')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            etiqueta="Tipo de periodo"
            opciones={OPCIONES_CATEGORIA}
            value={watch('categoriaPeriodo')}
            onChange={(evento) =>
              setValue('categoriaPeriodo', evento.target.value as CategoriaGanador, { shouldDirty: true })
            }
          />
          <Input
            etiqueta="Nombre del periodo (opcional)"
            autoComplete="off"
            maxLength={60}
            placeholder="Ej.: Diciembre 2026"
            error={errors.etiquetaPeriodo?.message}
            {...register('etiquetaPeriodo')}
          />
        </div>
        <Input
          etiqueta="Fecha de entrega"
          type="date"
          max={hoyCalendario()}
          error={errors.fechaEntrega?.message}
          {...register('fechaEntrega')}
        />
        <Textarea
          etiqueta="Felicitación o reseña (opcional)"
          rows={3}
          maxLength={500}
          longitudActual={watch('mensaje').length}
          error={errors.mensaje?.message}
          {...register('mensaje')}
        />
        <Input
          etiqueta="Visible en la página hasta (opcional)"
          type="date"
          min={watch('fechaEntrega') || undefined}
          ayuda="Si lo dejas vacío, seguirá visible hasta que lo ocultes manualmente."
          error={errors.visibleHasta?.message}
          {...register('visibleHasta')}
        />
        <Switch
          etiqueta="Visible en la página pública"
          descripcion="Puedes ocultarlo sin borrarlo."
          activado={watch('visiblePublico')}
          onCambiar={(valor) => setValue('visiblePublico', valor, { shouldDirty: true })}
        />
        {!editando && (
          <div className="flex flex-col gap-1">
            <Checkbox etiqueta="El cliente autorizó publicar su nombre y foto" {...register('autorizacionCliente')} />
            {errors.autorizacionCliente?.message && (
              <p role="alert" className="text-sm text-peligro">
                {errors.autorizacionCliente.message}
              </p>
            )}
          </div>
        )}
      </form>

      {ganador && (
        <section aria-label="Foto del ganador" className="mt-6 flex flex-col gap-3 border-t border-borde pt-5">
          <div className="max-w-sm">
            <GestorImagenPublica
              etiqueta="Foto del premio"
              ayuda="JPG, PNG o WEBP hasta 5 MB. Solo fotos que el cliente autorizó."
              imagenUrl={ganador.imagenUrl}
              onSubir={(archivo, alProgresar) => subida.mutateAsync({ id: ganador.id, archivo, alProgresar })}
              onQuitar={() => quitar.mutateAsync(ganador.id)}
            />
          </div>
        </section>
      )}
    </Modal>
  );
}
