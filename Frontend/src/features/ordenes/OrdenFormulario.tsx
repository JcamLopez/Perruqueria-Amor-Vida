import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { Textarea } from '../../components/ui/Textarea';
import { useDebounce } from '../../hooks/useDebounce';
import {
  useActualizarOrden,
  useCatalogoOrden,
  useCotizacion,
  useCrearOrden,
  useMascotaParaOrden,
} from '../../hooks/useOrdenes';
import { useToast } from '../../hooks/useToast';
import { ordenSchema, type OrdenFormulario as Valores } from '../../schemas/ordenes.schema';
import { extraerMensajeError } from '../../services/api';
import type { Cita } from '../../types/citas.types';
import type { CotizarPayload, ItemOrdenPayload, Orden, TipoItemOrden } from '../../types/ordenes.types';
import { aEntradaFechaHora, deEntradaFechaHora } from '../../utils/fechas';
import { claveItem, type ItemConocido } from '../../utils/ordenes';
import { AlertaBravo } from '../mascotas/AlertaBravo';
import { AvisoCitaOrden } from './AvisoCitaOrden';
import { AvisoConsentimiento } from './AvisoConsentimiento';
import { LineaEditor } from './LineaEditor';
import { ResumenTotales } from './ResumenTotales';
import { SelectorItemsOrden } from './SelectorItemsOrden';
import { SelectorMascotaOrden } from './SelectorMascotaOrden';

const LONGITUD_OBSERVACIONES = 2000;

const aPayload = (items: Valores['items']): ItemOrdenPayload[] =>
  items.map(({ tipo, itemId, cantidad, promocionId }) => ({ tipo, id: itemId, cantidad, promocionId }));

// Ítems que pidió el cliente al agendar (los que aún existen en el catálogo).
function itemsDeCita(cita: Cita): Valores['items'] {
  if (cita.paqueteId !== null) return [{ tipo: 'PAQUETE', itemId: cita.paqueteId, cantidad: 1, promocionId: null }];
  return cita.serviciosDetalle.flatMap((servicio) =>
    servicio.servicioId === null
      ? []
      : [{ tipo: 'SERVICIO' as const, itemId: servicio.servicioId, cantidad: 1, promocionId: null }],
  );
}

function valoresIniciales(orden: Orden | null, cita: Cita | null): Valores {
  if (!orden && cita) {
    return {
      mascotaId: null,
      fechaAtencion: aEntradaFechaHora(new Date()),
      observaciones: cita.observaciones ?? '',
      items: itemsDeCita(cita),
    };
  }
  return {
    mascotaId: orden?.mascota.id ?? null,
    fechaAtencion: aEntradaFechaHora(orden ? new Date(orden.fechaAtencion) : new Date()),
    observaciones: orden?.observaciones ?? '',
    items:
      orden?.items.map((item) => ({
        tipo: item.tipo,
        itemId: item.referenciaId,
        cantidad: item.cantidad,
        promocionId: item.promocionId,
      })) ?? [],
  };
}

// null = crear; una orden = editarla (la mascota no cambia). Con cita: nace de una solicitud pública.
export function OrdenFormulario({ orden, cita = null }: { orden: Orden | null; cita?: Cita | null }) {
  const toast = useToast();
  const navegar = useNavigate();
  const crear = useCrearOrden();
  const actualizar = useActualizarOrden();
  const iniciales = useMemo(() => valoresIniciales(orden, cita), []);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<Valores>({ resolver: zodResolver(ordenSchema), defaultValues: iniciales });
  const lineas = useFieldArray({ control, name: 'items' });

  const mascotaId = useWatch({ control, name: 'mascotaId' });
  const fecha = useWatch({ control, name: 'fechaAtencion' });
  const observaciones = useWatch({ control, name: 'observaciones' });
  const items = useWatch({ control, name: 'items' });

  // Al editar, la fecha solo se envía si se cambió: así no se recalculan descuentos ya registrados.
  const fechaParaEnviar = orden && fecha === iniciales.fechaAtencion ? undefined : deEntradaFechaHora(fecha);
  const fechaDeAtencion = fechaParaEnviar ?? orden?.fechaAtencion;

  const mascota = useMascotaParaOrden(mascotaId);
  const catalogo = useCatalogoOrden(fechaDeAtencion);

  const cotizar: CotizarPayload | null =
    items.length > 0 ? { ordenId: orden?.id, fechaAtencion: fechaParaEnviar, items: aPayload(items) } : null;
  const textoCotizar = JSON.stringify(cotizar);
  const textoDiferido = useDebounce(textoCotizar, 350);
  const cotizarDiferido = useMemo(() => JSON.parse(textoDiferido) as CotizarPayload | null, [textoDiferido]);
  const cotizacion = useCotizacion(cotizarDiferido);
  const cotizacionAlDia = textoCotizar === textoDiferido && !cotizacion.isPlaceholderData;
  const totales = cotizar && cotizacionAlDia && !cotizacion.isError ? cotizacion.data : undefined;

  // Lo ya registrado en la orden conserva su precio y composición; lo nuevo sale del catálogo activo.
  const registradas = new Map((orden?.items ?? []).map((item) => [claveItem(item.tipo, item.referenciaId), item]));
  function conocer(tipo: TipoItemOrden, id: number): ItemConocido {
    const registrada = registradas.get(claveItem(tipo, id));
    if (registrada) {
      return { nombre: registrada.descripcion, precio: registrada.precioUnitario, servicios: registrada.incluye };
    }
    if (tipo === 'SERVICIO') {
      const servicio = catalogo.data?.servicios.find((s) => s.id === id);
      return { nombre: servicio?.nombre ?? 'Servicio no disponible', precio: servicio?.precio ?? 0, servicios: [] };
    }
    const paquete = catalogo.data?.paquetes.find((p) => p.id === id);
    return {
      nombre: paquete?.nombre ?? 'Paquete no disponible',
      precio: paquete?.precio ?? 0,
      servicios: paquete?.servicios ?? [],
    };
  }

  const lineasConocidas = items.map((item) => ({
    tipo: item.tipo,
    id: item.itemId,
    ...conocer(item.tipo, item.itemId),
  }));

  const enviar = handleSubmit(async (datos) => {
    const comunes = { observaciones: datos.observaciones || null, items: aPayload(datos.items) };
    try {
      if (orden) {
        await actualizar.mutateAsync({ id: orden.id, datos: { ...comunes, fechaAtencion: fechaParaEnviar } });
        toast.exito('Orden actualizada');
        void navegar(`/panel/ordenes/${orden.id}`);
      } else {
        const creada = await crear.mutateAsync({
          ...comunes,
          mascotaId: datos.mascotaId ?? 0,
          fechaAtencion: fechaParaEnviar,
          ...(cita ? { citaId: cita.id } : {}),
        });
        toast.exito('Orden registrada');
        void navegar(`/panel/ordenes/${creada.id}`, { replace: true });
      }
    } catch (error: unknown) {
      setError('root', { message: extraerMensajeError(error) });
    }
  });

  const errorItems = errors.items?.message ?? errors.items?.root?.message;

  return (
    <form onSubmit={enviar} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-base font-bold text-texto">Atención</h2>
          {!orden && cita && <AvisoCitaOrden cita={cita} />}
          {orden ? (
            <p className="text-texto">
              <span className="font-semibold">{orden.mascota.nombre}</span> · {orden.propietario.nombreCompleto} ·
              Documento {orden.propietario.documento}
            </p>
          ) : (
            <Controller
              control={control}
              name="mascotaId"
              render={({ field }) => (
                <SelectorMascotaOrden
                  seleccion={field.value === null ? null : (mascota.data ?? null)}
                  onSeleccionar={(elegida) => field.onChange(elegida?.id ?? null)}
                  error={errors.mascotaId?.message}
                  deshabilitado={isSubmitting}
                />
              )}
            />
          )}
          {mascotaId !== null && mascota.data && (
            <>
              {mascota.data.esBravo && <AlertaBravo notasManejo={mascota.data.descripcion} />}
              {!mascota.data.tieneConsentimiento && <AvisoConsentimiento mascota={mascota.data} />}
            </>
          )}
          <Input
            etiqueta="Fecha y hora de la atención"
            type="datetime-local"
            error={errors.fechaAtencion?.message}
            ayuda="Las promociones se validan para este día."
            {...register('fechaAtencion')}
          />
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-base font-bold text-texto">Servicios y paquetes</h2>
          {items.length === 0 ? (
            <p className="text-sm text-texto-suave">Agrega lo que se le hará a la mascota desde el catálogo.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {lineas.fields.map((campo, indice) => {
                const item = items[indice];
                if (!item) return null;
                const registrada = registradas.get(claveItem(item.tipo, item.itemId));
                return (
                  <LineaEditor
                    key={campo.id}
                    tipo={item.tipo}
                    itemId={item.itemId}
                    item={conocer(item.tipo, item.itemId)}
                    cantidad={item.cantidad}
                    promocionId={item.promocionId}
                    promociones={catalogo.data?.promociones ?? []}
                    promocionRegistrada={
                      registrada?.promocionId && registrada.promocionDescripcion
                        ? { id: registrada.promocionId, descripcion: registrada.promocionDescripcion }
                        : null
                    }
                    cotizada={totales?.items[indice]}
                    onCantidad={(cantidad) => setValue(`items.${indice}.cantidad`, cantidad)}
                    onPromocion={(promocionId) => setValue(`items.${indice}.promocionId`, promocionId)}
                    onQuitar={() => lineas.remove(indice)}
                    deshabilitado={isSubmitting}
                  />
                );
              })}
            </ul>
          )}
          {errorItems && <Alert tono="error">{errorItems}</Alert>}
          {catalogo.isError && <Alert tono="error">{extraerMensajeError(catalogo.error)}</Alert>}
          {catalogo.isPending && <Spinner etiqueta="Cargando catálogo" />}
          {catalogo.data && (
            <SelectorItemsOrden
              catalogo={catalogo.data}
              lineas={lineasConocidas}
              onAgregar={(tipo, id) => lineas.append({ tipo, itemId: id, cantidad: 1, promocionId: null })}
              deshabilitado={isSubmitting}
            />
          )}
        </Card>

        <Card className="p-5">
          <Textarea
            etiqueta="Observaciones (opcional)"
            rows={3}
            maxLength={LONGITUD_OBSERVACIONES}
            longitudActual={observaciones.length}
            error={errors.observaciones?.message}
            {...register('observaciones')}
          />
        </Card>
      </div>

      <Card className="flex flex-col gap-4 p-5 lg:sticky lg:top-6">
        <h2 className="text-base font-bold text-texto">Resumen</h2>
        {!cotizar ? (
          <p className="text-sm text-texto-suave">El total aparecerá al agregar ítems.</p>
        ) : totales ? (
          <ResumenTotales
            subtotal={totales.subtotal}
            descuentoTotal={totales.descuentoTotal}
            total={totales.total}
          />
        ) : cotizacion.isError && cotizacionAlDia ? (
          <Alert tono="error">{extraerMensajeError(cotizacion.error)}</Alert>
        ) : (
          <p className="flex items-center gap-2 text-sm text-texto-suave">
            <Spinner tamano="sm" etiqueta="Calculando" />
            Calculando…
          </p>
        )}
        <p className="text-xs text-texto-suave">Calculado por el servidor; se confirma al guardar.</p>
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <Button type="submit" cargando={isSubmitting} anchoCompleto>
          {orden ? 'Guardar cambios' : 'Registrar orden'}
        </Button>
        <Link
          to={orden ? `/panel/ordenes/${orden.id}` : '/panel/ordenes'}
          className={clasesBoton('secundario', 'md', 'w-full')}
        >
          Cancelar
        </Link>
      </Card>
    </form>
  );
}
