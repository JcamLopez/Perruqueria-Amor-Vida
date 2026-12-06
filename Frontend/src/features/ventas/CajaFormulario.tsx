import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { CLIENTE_MOSTRADOR, ETIQUETAS_METODO_PAGO, OPCIONES_METODO_PAGO } from '../../config/ventas';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { useCotizacionVenta, useRegistrarVenta } from '../../hooks/useVentas';
import { cajaSchema, errorDeCantidad, type CajaEntrada, type CajaSalida } from '../../schemas/ventas.schema';
import { extraerMensajeError } from '../../services/api';
import type { ContenidoVentaPayload, ProductoParaVenta, PropietarioParaVenta } from '../../types/ventas.types';
import { formatearCOP } from '../../utils/moneda';
import { AlertaPremios } from '../fidelizacion/AlertaPremios';
import { ResumenTotales } from '../ordenes/ResumenTotales';
import { LineaProductoVenta } from './LineaProductoVenta';
import { OrdenesPorCobrar } from './OrdenesPorCobrar';
import { SelectorProductoVenta } from './SelectorProductoVenta';
import { SelectorPropietarioVenta } from './SelectorPropietarioVenta';

const LONGITUD_NOTAS = 500;

interface CajaFormularioProps {
  // Datos de partida cuando se llega con "Cobrar orden".
  propietarioInicial: PropietarioParaVenta | null;
  ordenInicial: number | null;
}

export function CajaFormulario({ propietarioInicial, ordenInicial }: CajaFormularioProps) {
  const toast = useToast();
  const navegar = useNavigate();
  const registrar = useRegistrarVenta();
  const [propietario, setPropietario] = useState(propietarioInicial);
  // Datos de cada producto agregado (el formulario solo guarda lo que se envía).
  const [catalogo, setCatalogo] = useState<Record<number, ProductoParaVenta>>({});
  const [porConfirmar, setPorConfirmar] = useState<CajaSalida | null>(null);
  const [rechazo, setRechazo] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<CajaEntrada, unknown, CajaSalida>({
    resolver: zodResolver(cajaSchema),
    defaultValues: {
      cliente: { mostrador: false, propietarioId: propietarioInicial?.id ?? null },
      ordenIds: ordenInicial ? [ordenInicial] : [],
      productos: [],
      metodoPago: '',
      notas: '',
    },
  });
  const lineas = useFieldArray({ control, name: 'productos' });

  const cliente = useWatch({ control, name: 'cliente' });
  const ordenIds = useWatch({ control, name: 'ordenIds' });
  const productos = useWatch({ control, name: 'productos' });
  const notas = useWatch({ control, name: 'notas' });

  const revalidar = { shouldValidate: isSubmitted };
  const hayContenido = ordenIds.length + productos.length > 0;
  const cantidadesValidas = productos.every((linea) => errorDeCantidad(linea.cantidad, linea.stock) === null);
  const payload: ContenidoVentaPayload | null =
    hayContenido && cantidadesValidas
      ? {
          propietarioId: cliente.mostrador ? null : cliente.propietarioId,
          ordenIds,
          productos: productos.map((linea) => ({
            productoId: linea.productoId,
            cantidad: Number(linea.cantidad),
            promocionId: linea.promocionId ? Number(linea.promocionId) : null,
          })),
        }
      : null;

  // Se difiere como texto para no consultar en cada tecla.
  const firma = payload ? JSON.stringify(payload) : '';
  const firmaDiferida = useDebounce(firma, 300);
  const consultado = useMemo(
    () => (firmaDiferida ? (JSON.parse(firmaDiferida) as ContenidoVentaPayload) : null),
    [firmaDiferida],
  );
  const cotizacion = useCotizacionVenta(consultado);
  const vista = firma ? cotizacion.data : undefined;
  // Solo se puede cobrar si la vista previa corresponde exactamente a lo que hay en pantalla.
  const alDia =
    vista !== undefined &&
    firma === firmaDiferida &&
    !cotizacion.isFetching &&
    !cotizacion.isPlaceholderData &&
    !cotizacion.isError;
  const calculando = firma !== '' && (firma !== firmaDiferida || cotizacion.isFetching);

  function cambiarPropietario(nuevo: PropietarioParaVenta | null) {
    setPropietario(nuevo);
    setRechazo(null);
    setValue('cliente', { mostrador: false, propietarioId: nuevo?.id ?? null }, revalidar);
    setValue('ordenIds', []);
  }

  function cambiarMostrador(mostrador: boolean) {
    setPropietario(null);
    setRechazo(null);
    setValue('cliente', { mostrador, propietarioId: null }, revalidar);
    setValue('ordenIds', []);
  }

  function alternarOrden(id: number) {
    setRechazo(null);
    setValue('ordenIds', ordenIds.includes(id) ? ordenIds.filter((otro) => otro !== id) : [...ordenIds, id]);
  }

  function agregarProducto(producto: ProductoParaVenta) {
    setRechazo(null);
    setCatalogo((actual) => ({ ...actual, [producto.id]: producto }));
    lineas.append(
      { productoId: producto.id, cantidad: '1', stock: producto.stockActual, promocionId: '' },
      { shouldFocus: false },
    );
  }

  async function confirmar() {
    if (!porConfirmar || !payload || !vista || !alDia || porConfirmar.metodoPago === '') return;
    try {
      const venta = await registrar.mutateAsync({
        ...payload,
        metodoPago: porConfirmar.metodoPago,
        notas: porConfirmar.notas,
        totalEsperado: vista.total,
      });
      toast.exito('Venta registrada');
      navegar(`/panel/ventas/${venta.id}`, { replace: true });
    } catch (error: unknown) {
      setPorConfirmar(null);
      setRechazo(extraerMensajeError(error));
    }
  }

  const lineasDeOrdenes = vista?.items.filter((item) => item.tipo !== 'PRODUCTO') ?? [];

  return (
    <form
      noValidate
      onSubmit={handleSubmit((datos) => {
        setRechazo(null);
        setPorConfirmar(datos);
      })}
      className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start"
    >
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-base font-bold text-texto">Cliente</h2>
          <Switch
            etiqueta={CLIENTE_MOSTRADOR}
            descripcion="Venta solo de productos, sin asociarla a un propietario."
            activado={cliente.mostrador}
            onCambiar={cambiarMostrador}
          />
          {!cliente.mostrador && (
            <SelectorPropietarioVenta
              seleccion={propietario}
              onSeleccionar={cambiarPropietario}
              error={errors.cliente?.propietarioId?.message}
            />
          )}
          {propietario && !propietario.activo && (
            <Alert>Este propietario está inactivo: solo puedes cobrarle órdenes pendientes.</Alert>
          )}
        </Card>

        {!cliente.mostrador && cliente.propietarioId !== null && (
          <AlertaPremios propietarioId={cliente.propietarioId} contexto="caja" />
        )}

        {!cliente.mostrador && cliente.propietarioId !== null && (
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-base font-bold text-texto">Órdenes por cobrar</h2>
            <OrdenesPorCobrar propietarioId={cliente.propietarioId} agregadas={ordenIds} onAlternar={alternarOrden} />
          </Card>
        )}

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-base font-bold text-texto">Productos</h2>
          <SelectorProductoVenta agregados={productos.map((linea) => linea.productoId)} onAgregar={agregarProducto} />
          {lineas.fields.length > 0 && (
            <ul className="flex flex-col gap-3" aria-label="Productos en el recibo">
              {lineas.fields.map((campo, indice) => {
                const linea = productos[indice];
                const producto = catalogo[campo.productoId];
                if (!linea || !producto) return null;
                return (
                  <LineaProductoVenta
                    key={campo.id}
                    producto={producto}
                    cotizada={
                      alDia
                        ? vista.items.find((i) => i.tipo === 'PRODUCTO' && i.referenciaId === campo.productoId)
                        : undefined
                    }
                    campoCantidad={register(`productos.${indice}.cantidad`)}
                    campoPromocion={register(`productos.${indice}.promocionId`)}
                    errorCantidad={errorDeCantidad(linea.cantidad, linea.stock) ?? undefined}
                    onQuitar={() => {
                      setRechazo(null);
                      lineas.remove(indice);
                    }}
                  />
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="flex flex-col gap-4 p-5 lg:sticky lg:top-20">
        <h2 className="text-base font-bold text-texto">Resumen del cobro</h2>
        {!hayContenido && <p className="text-texto-suave">Agrega una orden o un producto para ver el total.</p>}
        {rechazo && (
          <Alert tono="error" titulo="No se registró la venta">
            {rechazo}
          </Alert>
        )}
        {firma !== '' && cotizacion.isError && firma === firmaDiferida && (
          <Alert tono="error">{extraerMensajeError(cotizacion.error)}</Alert>
        )}
        {vista && (
          <>
            <ul className="divide-y divide-borde" aria-label="Detalle del recibo">
              {[...lineasDeOrdenes, ...vista.items.filter((item) => item.tipo === 'PRODUCTO')].map((item, indice) => (
                <li key={`${item.tipo}-${item.referenciaId}-${indice}`} className="flex flex-col py-2 first:pt-0">
                  <span className="flex justify-between gap-3">
                    <span className="text-texto">
                      {item.descripcion}
                      {item.cantidad > 1 && ` ×${item.cantidad}`}
                      {item.mascota && <span className="text-texto-suave"> · {item.mascota.nombre}</span>}
                    </span>
                    <span className="shrink-0 text-texto tabular-nums">{formatearCOP(item.total)}</span>
                  </span>
                  {item.promocionDescripcion && (
                    <span className="text-xs text-exito tabular-nums">
                      {item.promocionDescripcion}: − {formatearCOP(item.descuento)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <ResumenTotales subtotal={vista.subtotal} descuentoTotal={vista.descuentoTotal} total={vista.total} />
          </>
        )}
        {calculando && (
          <p className="flex items-center gap-2 text-sm text-texto-suave" role="status">
            <Spinner tamano="sm" etiqueta="Calculando" />
            Calculando…
          </p>
        )}
        <Select
          etiqueta="Método de pago"
          placeholder="Selecciona el método"
          opciones={OPCIONES_METODO_PAGO}
          error={errors.metodoPago?.message}
          {...register('metodoPago')}
        />
        <Textarea
          etiqueta="Notas (opcional)"
          rows={2}
          maxLength={LONGITUD_NOTAS}
          longitudActual={notas.length}
          error={errors.notas?.message}
          {...register('notas')}
        />
        <div className="flex flex-col gap-2">
          <Button type="submit" anchoCompleto disabled={!alDia}>
            {alDia ? `Cobrar ${formatearCOP(vista.total)}` : 'Cobrar'}
          </Button>
          <Link to="/panel/ventas" className={clasesBoton('secundario', 'md', 'w-full')}>
            Cancelar
          </Link>
        </div>
      </Card>

      <ConfirmDialog
        abierto={porConfirmar !== null}
        titulo="Confirmar venta"
        textoConfirmar="Registrar venta"
        textoCancelar="Revisar"
        cargando={registrar.isPending}
        onConfirmar={() => void confirmar()}
        onCancelar={() => setPorConfirmar(null)}
      >
        {porConfirmar && vista && porConfirmar.metodoPago !== '' && (
          <div className="flex flex-col gap-3">
            <p>
              Vas a cobrar <strong className="tabular-nums">{formatearCOP(vista.total)}</strong> en{' '}
              {ETIQUETAS_METODO_PAGO[porConfirmar.metodoPago].toLowerCase()} a{' '}
              <strong>{vista.propietario?.nombreCompleto ?? CLIENTE_MOSTRADOR}</strong>.
            </p>
            <Alert>Las ventas son definitivas: no se pueden editar ni anular desde el panel.</Alert>
          </div>
        )}
      </ConfirmDialog>
    </form>
  );
}
