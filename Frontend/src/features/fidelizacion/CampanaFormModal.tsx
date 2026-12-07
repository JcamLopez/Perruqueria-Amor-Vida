import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import {
  OPCIONES_ALCANCE_FIDELIZACION,
  OPCIONES_PERIODICIDAD,
  OPCIONES_TIPO_META,
} from '../../config/fidelizacion';
import { useActualizarCampana, useCrearCampana } from '../../hooks/useFidelizacion';
import { useToast } from '../../hooks/useToast';
import {
  campanaSchema,
  type CampanaFormularioEntrada,
  type CampanaFormularioSalida,
} from '../../schemas/fidelizacion.schema';
import type { Campana } from '../../types/fidelizacion.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { ayudaPrecio } from '../../utils/moneda';

const CAMPOS = [
  'titulo',
  'descripcion',
  'tipoMeta',
  'valorMeta',
  'periodicidad',
  'fechaInicio',
  'fechaFin',
  'alcance',
  'recompensaDescripcion',
  'visiblePublico',
  'activo',
] as const;

const VACIO: CampanaFormularioEntrada = {
  titulo: '',
  descripcion: '',
  tipoMeta: 'MONTO',
  valorMeta: '',
  periodicidad: 'MES',
  fechaInicio: '',
  fechaFin: '',
  alcance: 'TODO',
  recompensaDescripcion: '',
  visiblePublico: true,
  activo: true,
};

const LONGITUD_DESCRIPCION = 1000;

interface CampanaFormModalProps {
  abierto: boolean;
  // null = crear; una campaña = editarla.
  campana: Campana | null;
  onCerrar: () => void;
}

export function CampanaFormModal({ abierto, campana, onCerrar }: CampanaFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearCampana();
  const actualizar = useActualizarCampana();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CampanaFormularioEntrada, unknown, CampanaFormularioSalida>({
    resolver: zodResolver(campanaSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(
      campana
        ? {
            titulo: campana.titulo,
            descripcion: campana.descripcion,
            tipoMeta: campana.tipoMeta,
            valorMeta: String(campana.valorMeta),
            periodicidad: campana.periodicidad,
            fechaInicio: campana.fechaInicio ?? '',
            fechaFin: campana.fechaFin ?? '',
            alcance: campana.alcance,
            recompensaDescripcion: campana.recompensa,
            visiblePublico: campana.visiblePublico,
            activo: campana.activo,
          }
        : VACIO,
    );
  }, [abierto, campana, reset]);

  const tipoMeta = watch('tipoMeta');
  const periodicidad = watch('periodicidad');
  const valorMeta = watch('valorMeta');
  const descripcion = watch('descripcion');
  const fechaInicio = watch('fechaInicio');
  // Con premios ya entregados, lo que define cómo se mide la meta no se puede cambiar.
  const bloqueada = (campana?.totalRedenciones ?? 0) > 0;

  const enviar = handleSubmit(async (datos) => {
    try {
      if (campana) {
        await actualizar.mutateAsync({ id: campana.id, datos });
        toast.exito('Campaña actualizada');
      } else {
        await crear.mutateAsync(datos);
        toast.exito('Campaña creada');
      }
      onCerrar();
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={campana ? 'Editar campaña' : 'Nueva campaña'}
      descripcion={campana ? campana.titulo : 'Define la meta, el periodo que se mide y el premio.'}
      bloqueado={isSubmitting}
      tamano="lg"
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {campana ? 'Guardar cambios' : 'Crear campaña'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        {bloqueada && (
          <Alert>
            Esta campaña ya entregó premios: solo puedes cambiar el título, la descripción, la recompensa y la
            visibilidad. Para otra meta o periodo, crea una campaña nueva.
          </Alert>
        )}
        <Input
          etiqueta="Título"
          autoComplete="off"
          maxLength={150}
          error={errors.titulo?.message}
          {...register('titulo')}
        />
        <Textarea
          etiqueta="Descripción pública"
          rows={3}
          maxLength={LONGITUD_DESCRIPCION}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          ayuda="Explica la meta como la verá el cliente en la página pública."
          {...register('descripcion')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            etiqueta="Tipo de meta"
            opciones={OPCIONES_TIPO_META}
            disabled={bloqueada}
            error={errors.tipoMeta?.message}
            {...register('tipoMeta', {
              onChange: () => {
                setValue('valorMeta', '');
                clearErrors('valorMeta');
              },
            })}
          />
          <Input
            key={tipoMeta}
            etiqueta={tipoMeta === 'MONTO' ? 'Monto a superar' : 'Cantidad de compras'}
            inputMode={tipoMeta === 'MONTO' ? 'decimal' : 'numeric'}
            autoComplete="off"
            placeholder={tipoMeta === 'MONTO' ? '50000' : '20'}
            className="tabular-nums"
            disabled={bloqueada}
            error={errors.valorMeta?.message}
            ayuda={tipoMeta === 'MONTO' ? ayudaPrecio(valorMeta) : 'Cada venta cuenta como una compra.'}
            {...register('valorMeta')}
          />
          <Select
            etiqueta="Periodicidad"
            opciones={OPCIONES_PERIODICIDAD}
            disabled={bloqueada}
            error={errors.periodicidad?.message}
            {...register('periodicidad', { onChange: () => clearErrors(['fechaInicio', 'fechaFin']) })}
          />
          <Select
            etiqueta="Qué se cuenta"
            opciones={OPCIONES_ALCANCE_FIDELIZACION}
            disabled={bloqueada}
            error={errors.alcance?.message}
            {...register('alcance')}
          />
        </div>

        {periodicidad === 'HISTORICO' ? (
          <Alert>
            Cada vez que el cliente completa la meta gana un premio, sin fecha de vencimiento. Se cuenta desde la
            fecha de inicio o, si no la indicas, desde que creas la campaña.
          </Alert>
        ) : periodicidad === 'RANGO' ? null : (
          <Alert>
            El avance se reinicia con cada {{ DIA: 'día', SEMANA: 'semana (de lunes a domingo)', MES: 'mes', ANIO: 'año' }[periodicidad]}. Las
            fechas son opcionales y limitan cuándo está vigente la campaña.
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            etiqueta={
              periodicidad === 'RANGO'
                ? 'Fecha de inicio'
                : periodicidad === 'HISTORICO'
                  ? 'Contar desde (opcional)'
                  : 'Vigente desde (opcional)'
            }
            type="date"
            disabled={bloqueada}
            error={errors.fechaInicio?.message}
            {...register('fechaInicio')}
          />
          {periodicidad !== 'HISTORICO' && (
            <Input
              etiqueta={periodicidad === 'RANGO' ? 'Fecha de fin' : 'Vigente hasta (opcional)'}
              type="date"
              min={fechaInicio || undefined}
              disabled={bloqueada}
              error={errors.fechaFin?.message}
              ayuda="Incluye ese día completo."
              {...register('fechaFin')}
            />
          )}
        </div>

        <Input
          etiqueta="Recompensa"
          autoComplete="off"
          maxLength={255}
          placeholder="Un shampoo gratis"
          error={errors.recompensaDescripcion?.message}
          {...register('recompensaDescripcion')}
        />

        <div className="flex flex-col divide-y divide-borde rounded-control border border-borde px-4 py-1">
          <Controller
            control={control}
            name="activo"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Campaña activa"
                descripcion="Las campañas pausadas no miden compras ni muestran su avance en caja."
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
                descripcion="Si lo desactivas, solo el equipo verá esta campaña en el panel."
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
