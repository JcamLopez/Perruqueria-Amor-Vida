import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { ETIQUETAS_ESPECIE, ETIQUETAS_TEMPERAMENTO } from '../../config/mascotas';
import { useActualizarMascota, useCrearMascota } from '../../hooks/useMascotas';
import { useToast } from '../../hooks/useToast';
import { mascotaSchema, type MascotaFormularioEntrada, type ModoEdad } from '../../schemas/mascotas.schema';
import type { Mascota, MascotaPayload, PropietarioDeMascota } from '../../types/mascotas.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { hoyCalendario } from '../../utils/fechas';
import { SelectorPropietario } from './SelectorPropietario';

const CAMPOS = [
  'nombre',
  'propietarioId',
  'especie',
  'raza',
  'temperamento',
  'fechaNacimiento',
  'edadManual',
  'descripcion',
] as const;

const MAXIMO_NOTAS = 2000;

const OPCIONES_ESPECIE = (['PERRO', 'GATO'] as const).map((valor) => ({ valor, etiqueta: ETIQUETAS_ESPECIE[valor] }));
const OPCIONES_TEMPERAMENTO = (['DOCIL', 'NERVIOSO', 'BRAVO'] as const).map((valor) => ({
  valor,
  etiqueta: ETIQUETAS_TEMPERAMENTO[valor],
}));
const OPCIONES_MODO_EDAD: Array<{ valor: ModoEdad; etiqueta: string }> = [
  { valor: 'fecha', etiqueta: 'Fecha de nacimiento' },
  { valor: 'manual', etiqueta: 'Edad aproximada' },
];

function valoresIniciales(mascota: Mascota | null, propietario: PropietarioDeMascota | null): MascotaFormularioEntrada {
  return {
    nombre: mascota?.nombre ?? '',
    propietarioId: mascota?.propietario.id ?? propietario?.id ?? 0,
    especie: mascota?.especie ?? '',
    raza: mascota?.raza ?? '',
    temperamento: mascota?.temperamento ?? 'DOCIL',
    modoEdad: mascota?.edadManual ? 'manual' : 'fecha',
    fechaNacimiento: mascota?.fechaNacimiento ?? '',
    edadManual: mascota?.edadManual ?? '',
    descripcion: mascota?.descripcion ?? '',
  };
}

interface MascotaFormModalProps {
  abierto: boolean;
  // null = agregar; una mascota = editarla.
  mascota: Mascota | null;
  // Propietario ya elegido al agregar desde su ficha.
  propietarioInicial?: PropietarioDeMascota | null;
  onCerrar: () => void;
  onAgregada?: (mascota: Mascota) => void;
}

export function MascotaFormModal({
  abierto,
  mascota,
  propietarioInicial = null,
  onCerrar,
  onAgregada,
}: MascotaFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearMascota();
  const actualizar = useActualizarMascota();
  const [propietario, setPropietario] = useState<PropietarioDeMascota | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MascotaFormularioEntrada, unknown, MascotaPayload>({
    resolver: zodResolver(mascotaSchema),
    defaultValues: valoresIniciales(null, null),
  });

  useEffect(() => {
    if (!abierto) return;
    reset(valoresIniciales(mascota, propietarioInicial));
    setPropietario(mascota?.propietario ?? propietarioInicial);
  }, [abierto, mascota, propietarioInicial, reset]);

  const [modoEdad, temperamento, descripcion] = useWatch({
    control,
    name: ['modoEdad', 'temperamento', 'descripcion'],
  });

  const enviar = handleSubmit(async (datos) => {
    try {
      if (mascota) {
        await actualizar.mutateAsync({ id: mascota.id, datos });
        toast.exito('Ficha actualizada');
        onCerrar();
      } else {
        const creada = await crear.mutateAsync(datos);
        toast.exito(`Mascota agregada: ${creada.nombre}`);
        onCerrar();
        onAgregada?.(creada);
      }
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  const propietarioInactivo = propietario !== null && !propietario.activo;

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={mascota ? `Editar a ${mascota.nombre}` : 'Agregar mascota'}
      descripcion={mascota ? undefined : 'Luego podrás cargar su consentimiento informado desde la ficha.'}
      tamano="lg"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {mascota ? 'Guardar cambios' : 'Agregar mascota'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input etiqueta="Nombre" autoComplete="off" error={errors.nombre?.message} {...register('nombre')} />
          <Select
            etiqueta="Especie"
            placeholder="Selecciona la especie"
            opciones={OPCIONES_ESPECIE}
            error={errors.especie?.message}
            {...register('especie')}
          />
        </div>

        <SelectorPropietario
          soloActivos
          seleccion={propietario}
          onSeleccionar={(elegido) => {
            setPropietario(elegido);
            setValue('propietarioId', elegido?.id ?? 0, { shouldValidate: true, shouldDirty: true });
          }}
          error={errors.propietarioId?.message}
          ayuda={
            propietarioInactivo
              ? 'Este propietario está inactivo. Para guardar cambios, asígnala a un propietario activo.'
              : undefined
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input etiqueta="Raza (opcional)" autoComplete="off" error={errors.raza?.message} {...register('raza')} />
          <Select
            etiqueta="Temperamento"
            opciones={OPCIONES_TEMPERAMENTO}
            error={errors.temperamento?.message}
            {...register('temperamento')}
          />
        </div>

        {temperamento === 'BRAVO' && (
          <p className="-mt-2 flex items-start gap-2 rounded-control border border-peligro/25 bg-peligro-50 px-3 py-2.5 text-sm text-red-900">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-peligro" />
            Se mostrará una alerta roja en su ficha y en sus órdenes de servicio. Describe abajo cómo manejarla.
          </p>
        )}

        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">Edad</legend>
          <Controller
            control={control}
            name="modoEdad"
            render={({ field }) => (
              <ControlSegmentado
                etiqueta="¿Cómo registras la edad?"
                opciones={OPCIONES_MODO_EDAD}
                valor={field.value}
                onCambiar={field.onChange}
                anchoCompleto
              />
            )}
          />
          {modoEdad === 'fecha' ? (
            <Input
              key="fecha"
              etiqueta="Fecha de nacimiento (opcional)"
              type="date"
              max={hoyCalendario()}
              ayuda="Si no la sabes exacta, usa una aproximada; la edad se calcula sola."
              error={errors.fechaNacimiento?.message}
              {...register('fechaNacimiento')}
            />
          ) : (
            <Input
              key="manual"
              etiqueta="Edad aproximada (opcional)"
              placeholder="Por ejemplo: cerca de 3 años"
              autoComplete="off"
              error={errors.edadManual?.message}
              {...register('edadManual')}
            />
          )}
        </fieldset>

        <Textarea
          etiqueta="Notas de manejo (opcional)"
          placeholder="Señas particulares, alergias, cuidados especiales o cómo manejarla"
          maxLength={MAXIMO_NOTAS}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          {...register('descripcion')}
        />
      </form>
    </Modal>
  );
}
