import { Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { OPCIONES_METODO_PAGO } from '../../config/ventas';
import { VentasTabla } from '../../features/ventas/VentasTabla';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { usePropietarioParaVenta, useVentas } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';
import type { TipoCliente } from '../../types/ventas.types';

const POR_PAGINA = 20;

const OPCIONES_CLIENTE: Array<{ valor: TipoCliente; etiqueta: string }> = [
  { valor: 'propietario', etiqueta: 'Con propietario' },
  { valor: 'mostrador', etiqueta: 'Cliente mostrador' },
];

const OPCIONES_ORDEN = [
  { valor: 'desc', etiqueta: 'Más recientes primero' },
  { valor: 'asc', etiqueta: 'Más antiguas primero' },
];

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function VentasPage() {
  const url = useParametrosUrl();
  const q = url.texto('q');
  const metodoPago = OPCIONES_METODO_PAGO.find((opcion) => opcion.valor === url.texto('metodo'))?.valor;
  const cliente = OPCIONES_CLIENTE.find((opcion) => opcion.valor === url.texto('cliente'))?.valor;
  const propietarioId = url.entero('propietario') ?? null;
  const desde = FECHA.test(url.texto('desde')) ? url.texto('desde') : '';
  const hasta = FECHA.test(url.texto('hasta')) ? url.texto('hasta') : '';
  const direccion = url.texto('direccion') === 'asc' ? 'asc' : 'desc';
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);
  const rangoInvalido = desde !== '' && hasta !== '' && hasta < desde;

  const propietario = usePropietarioParaVenta(propietarioId);
  const ventas = useVentas({
    busqueda: q || undefined,
    metodoPago,
    cliente,
    propietarioId: propietarioId ?? undefined,
    desde: desde || undefined,
    hasta: rangoInvalido ? undefined : hasta || undefined,
    direccion,
    pagina,
    porPagina: POR_PAGINA,
  });
  const datos = ventas.data;
  const hayFiltros = q !== '' || !!metodoPago || !!cliente || propietarioId !== null || desde !== '' || hasta !== '';

  function quitarFiltros() {
    setBusqueda('');
    url.actualizar({
      q: undefined,
      metodo: undefined,
      cliente: undefined,
      propietario: undefined,
      desde: undefined,
      hasta: undefined,
    });
  }

  return (
    <>
      <MetaPrivada titulo="Ventas" />
      <EncabezadoPagina
        titulo="Ventas"
        descripcion="Cobros de servicios y productos. Cada venta es definitiva."
        accion={
          <Link to="/panel/ventas/nueva" className={clasesBoton('primario', 'md', 'w-full sm:w-auto')}>
            <Plus aria-hidden className="size-4" />
            Nueva venta
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <CampoBusqueda
          etiqueta="Buscar ventas"
          placeholder="Buscar por número de venta, documento o nombre"
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        {propietarioId !== null && (
          <Button
            variante="secundario"
            tamano="sm"
            className="self-start"
            onClick={() => url.actualizar({ propietario: undefined })}
          >
            Compras de {propietario.data?.nombreCompleto ?? 'un propietario'}
            <X aria-label="Quitar filtro" className="size-4" />
          </Button>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            etiqueta="Desde"
            type="date"
            value={desde}
            onChange={(evento) => url.actualizar({ desde: evento.target.value })}
          />
          <Input
            etiqueta="Hasta"
            type="date"
            value={hasta}
            min={desde || undefined}
            error={rangoInvalido ? 'No puede ser anterior a «Desde»' : undefined}
            onChange={(evento) => url.actualizar({ hasta: evento.target.value })}
          />
          <Select
            etiqueta="Método de pago"
            placeholder="Todos"
            opciones={OPCIONES_METODO_PAGO}
            value={metodoPago ?? ''}
            onChange={(evento) => url.actualizar({ metodo: evento.target.value })}
          />
          <Select
            etiqueta="Tipo de cliente"
            placeholder="Todos"
            opciones={OPCIONES_CLIENTE}
            value={cliente ?? ''}
            onChange={(evento) => url.actualizar({ cliente: evento.target.value })}
          />
          <Select
            etiqueta="Orden"
            opciones={OPCIONES_ORDEN}
            value={direccion}
            onChange={(evento) => url.actualizar({ direccion: evento.target.value === 'asc' ? 'asc' : undefined })}
          />
        </div>
      </div>

      <EstadoConsulta
        cargando={ventas.isPending}
        error={ventas.isError ? extraerMensajeError(ventas.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando ventas"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>No hay ventas con estos filtros.</p>
              <Button variante="secundario" tamano="sm" onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Aún no hay ventas. Registra el primer cobro.'
          )
        }
        onReintentar={() => void ventas.refetch()}
      >
        {datos && (
          <>
            <VentasTabla ventas={datos.datos} />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={ventas.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'venta', plural: 'ventas' }}
            />
          </>
        )}
      </EstadoConsulta>
    </>
  );
}
