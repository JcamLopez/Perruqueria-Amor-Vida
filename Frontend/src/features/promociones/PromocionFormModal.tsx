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
import { ALCANCES_PROMOCION, TIPOS_DESCUENTO } from '../../config/promociones';
import { useActualizarPromocion, useCrearPromocion } from '../../hooks/usePromociones';
import { useToast } from '../../hooks/useToast';
import {
  promocionSchema,
  type PromocionFormularioEntrada,
  type PromocionFormularioSalida,
} from '../../schemas/promociones.schema';
import type { AlcancePromocion, Promocion, TipoDescuento } from '../../types/promociones.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { ayudaPrecio } from '../../utils/moneda';
import { SelectorItemPromocion } from './SelectorItemPromocion';
import { SelectorProductoPromocion } from './SelectorProductoPromocion';

const CAMPOS = [
  'nombre',
  'descripcion',
  'tipoDescuento',
  'valor',
  'aplicaA',
  'referenciaId',
  'fechaInicio',
  'fechaFin',
  'activo',
  'visiblePublico',
] as const;

const VACIO: PromocionFormularioEntrada = {
  nombre: '',
  descripcion: '',
  tipoDescuento: 'PORCENTAJE',
  valor: '',
  aplicaA: 'SERVICIO',
  referenciaId: null,
  fechaInicio: '',
  fechaFin: '',
  activo: true,
  visiblePublico: true,
};

const LONGITUD_DESCRIPCION = 1000;

const OPCIONES_TIPO = Object.entries(TIPOS_DESCUENTO).map(([valor, etiqueta]) => ({ valor, etiqueta }));

function opcionesAlcance(tipo: TipoDescuento) {
  return (Object.entries(ALCANCES_PROMOCION) as Array<[AlcancePromocion, string]>).map(([valor, etiqueta]) => {
    const soloPorcentaje = valor === 'GENERAL' && tipo !== 'PORCENTAJE';
    return { valor, etiqueta: soloPorcentaje ? `${etiqueta} (solo porcentaje)` : etiqueta, deshabilitada: soloPorcentaje };
  });
}

interface PromocionFormModalProps {
  abierto: boolean;
  // null = crear; una promoción = editarla.
  promocion: Promocion | null;
  onCerrar: () => void;
}

export function PromocionFormModal({ abierto, promocion, onCerrar }: PromocionFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearPromocion();
  const actualizar = useActualizarPromocion();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PromocionFormularioEntrada, unknown, PromocionFormularioSalida>({
    resolver: zodResolver(promocionSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(
      promocion
        ? {
            nombre: promocion.nombre,
            descripcion: promocion.descripcion ?? '',
            tipoDescuento: promocion.tipoDescuento,
            valor: promocion.valor === null ? '' : String(promocion.valor),
            aplicaA: promocion.aplicaA,
            referenciaId: promocion.referenciaId,
            fechaInicio: promocion.fechaInicio ?? '',
            fechaFin: promocion.fechaFin ?? '',
            activo: promocion.activo,
            visiblePublico: promocion.visiblePublico,
          }
        : VACIO,
    );
  }, [abierto, promocion, reset]);

  const tipo = watch('tipoDescuento');
  const aplicaA = watch('aplicaA');
  const valor = watch('valor');
  const descripcion = watch('descripcion');
  const fechaInicio = watch('fechaInicio');
  const itemGuardado = promocion && promocion.aplicaA === aplicaA ? promocion.item : null;

  // Un porcentaje y un precio no son intercambiables: al cambiar de tipo se limpia el valor.
  function alCambiarTipo(nuevo: string) {
    setValue('valor', '');
    clearErrors(['valor', 'aplicaA']);
    if (nuevo !== 'PORCENTAJE' && getValues('aplicaA') === 'GENERAL') {
      setValue('aplicaA', 'SERVICIO');
      setValue('referenciaId', null);
    }
  }

  function alCambiarAlcance() {
    setValue('referenciaId', null);
    clearErrors(['aplicaA', 'referenciaId']);
  }

  const enviar = handleSubmit(async (datos) => {
    try {
      if (promocion) {
        await actualizar.mutateAsync({ id: promocion.id, datos });
        toast.exito('Promoción actualizada');
      } else {
        await crear.mutateAsync(datos);
        toast.exito('Promoción creada');
      }
      onCerrar();
    } catch (error: unknown) {
      // Las reglas de negocio (p. ej. ítem inactivo) llegan sin campo: se muestran arriba.
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={promocion ? 'Editar promoción' : 'Nueva promoción'}
      descripcion={promocion ? promocion.nombre : 'Define el beneficio, a qué aplica y cuándo está disponible.'}
      bloqueado={isSubmitting}
      tamano="lg"
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {promocion ? 'Guardar cambios' : 'Crear promoción'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Input
          etiqueta="Nombre"
          autoComplete="off"
          maxLength={120}
          error={errors.nombre?.message}
          {...register('nombre')}
        />

        <Select
          etiqueta="Tipo de promoción"
          opciones={OPCIONES_TIPO}
          error={errors.tipoDescuento?.message}
          {...register('tipoDescuento', { onChange: (evento) => alCambiarTipo((evento.target as HTMLSelectElement).value) })}
        />

        {tipo === 'DOS_POR_UNO' ? (
          <Alert tono="info">Por cada dos unidades del mismo ítem se cobra una. No necesita valor.</Alert>
        ) : (
          <Input
            key={tipo}
            etiqueta={tipo === 'PORCENTAJE' ? 'Porcentaje de descuento' : 'Precio promocional por unidad'}
            inputMode="decimal"
            autoComplete="off"
            placeholder={tipo === 'PORCENTAJE' ? '20' : '25000'}
            className="tabular-nums"
            error={errors.valor?.message}
            ayuda={tipo === 'PORCENTAJE' ? 'Mayor que 0 y hasta 100.' : ayudaPrecio(valor)}
            {...register('valor')}
          />
        )}

        <Select
          etiqueta="Aplica a"
          opciones={opcionesAlcance(tipo)}
          error={errors.aplicaA?.message}
          {...register('aplicaA', { onChange: alCambiarAlcance })}
        />

        {(aplicaA === 'SERVICIO' || aplicaA === 'PAQUETE') && (
          <Controller
            control={control}
            name="referenciaId"
            render={({ field }) => (
              <SelectorItemPromocion
                key={aplicaA}
                tipo={aplicaA}
                seleccionId={field.value}
                itemGuardado={itemGuardado}
                onSeleccionar={(item) => field.onChange(item?.id ?? null)}
                error={errors.referenciaId?.message}
                deshabilitado={isSubmitting}
              />
            )}
          />
        )}
        {aplicaA === 'PRODUCTO' && (
          <Controller
            control={control}
            name="referenciaId"
            render={({ field }) => (
              <SelectorProductoPromocion
                seleccionId={field.value}
                itemGuardado={itemGuardado}
                onSeleccionar={(item) => field.onChange(item?.id ?? null)}
                error={errors.referenciaId?.message}
                deshabilitado={isSubmitting}
              />
            )}
          />
        )}
        {itemGuardado && !itemGuardado.activo && (
          <Alert tono="error">
            «{itemGuardado.nombre}» está inactivo. Elige un ítem activo o reactívalo para poder guardar.
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            etiqueta="Fecha de inicio (opcional)"
            type="date"
            error={errors.fechaInicio?.message}
            {...register('fechaInicio')}
          />
          <Input
            etiqueta="Fecha de fin (opcional)"
            type="date"
            min={fechaInicio || undefined}
            error={errors.fechaFin?.message}
            ayuda="Incluye ese día completo. Vacía = sin vencimiento."
            {...register('fechaFin')}
          />
        </div>

        <Textarea
          etiqueta="Descripción (opcional)"
          rows={3}
          maxLength={LONGITUD_DESCRIPCION}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          ayuda="Se muestra en la página pública si la promoción es visible."
          {...register('descripcion')}
        />

        <div className="flex flex-col divide-y divide-borde rounded-control border border-borde px-4 py-1">
          <Controller
            control={control}
            name="activo"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Promoción activa"
                descripcion="Las promociones inactivas no se aplican aunque estén dentro de sus fechas."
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
                descripcion="Si lo desactivas, solo el equipo verá esta promoción en el panel."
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
