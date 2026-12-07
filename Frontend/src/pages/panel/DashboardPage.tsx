import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { Banknote, Receipt, RefreshCw, Scissors, ShoppingCart } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Button } from '../../components/ui/Button';
import { OPCIONES_PERIODO, RANGO_MAXIMO_ANIOS } from '../../config/dashboard';
import { ETIQUETAS_METODO_PAGO } from '../../config/ventas';
import { AlertasInventario } from '../../features/dashboard/AlertasInventario';
import { BarrasProporcion } from '../../features/dashboard/BarrasProporcion';
import { textoPeriodo } from '../../features/dashboard/formatoDashboard';
import { GraficoEvolucion } from '../../features/dashboard/GraficoEvolucion';
import { RankingLista } from '../../features/dashboard/RankingLista';
import { SelectorPeriodo } from '../../features/dashboard/SelectorPeriodo';
import { TarjetaKpi } from '../../features/dashboard/TarjetaKpi';
import { CLAVE_DASHBOARD } from '../../hooks/clavesConsulta';
import { useResumenDashboard } from '../../hooks/useDashboard';
import { useParametrosUrl } from '../../hooks/useParametrosUrl';
import { extraerMensajeError } from '../../services/api';
import type { PeriodoDashboard } from '../../types/dashboard.types';
import { formatearCOP } from '../../utils/moneda';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MILISEGUNDOS_POR_DIA = 86_400_000;

function primerDiaDelMes(): string {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-01`;
}

function hoy(): string {
  const ahora = new Date();
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
}

// Mismas reglas que el Backend: hasta no anterior a desde y máximo 5 años.
function validarRango(desde: string, hasta: string): string | null {
  if (!FECHA.test(desde) || !FECHA.test(hasta)) return null;
  if (hasta < desde) return 'La fecha final no puede ser anterior a la inicial';
  const dias = (Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MILISEGUNDOS_POR_DIA + 1;
  return dias > RANGO_MAXIMO_ANIOS * 365 + 1 ? `El rango no puede superar ${RANGO_MAXIMO_ANIOS} años` : null;
}

export function DashboardPage() {
  const url = useParametrosUrl();
  const queryClient = useQueryClient();
  const periodo = OPCIONES_PERIODO.find((opcion) => opcion.valor === url.texto('periodo'))?.valor ?? 'dia';
  const desde = FECHA.test(url.texto('desde')) ? url.texto('desde') : '';
  const hasta = FECHA.test(url.texto('hasta')) ? url.texto('hasta') : '';
  const errorRango = periodo === 'rango' ? validarRango(desde, hasta) : null;
  const rangoCompleto = periodo !== 'rango' || (desde !== '' && hasta !== '' && errorRango === null);

  const resumen = useResumenDashboard(
    periodo === 'rango' ? { periodo, desde, hasta } : { periodo },
    rangoCompleto,
  );
  const actualizando = useIsFetching({ queryKey: CLAVE_DASHBOARD }) > 0;
  const datos = resumen.data;

  function cambiarPeriodo(nuevo: PeriodoDashboard) {
    // Al elegir "Personalizado" se propone el mes en curso para que ya haya un rango válido.
    url.actualizar(
      nuevo === 'rango'
        ? { periodo: nuevo, desde: desde || primerDiaDelMes(), hasta: hasta || hoy() }
        : { periodo: nuevo === 'dia' ? undefined : nuevo, desde: undefined, hasta: undefined },
    );
  }

  return (
    <>
      <MetaPrivada titulo="Dashboard" />
      <EncabezadoPagina
        titulo="Dashboard"
        descripcion={datos ? textoPeriodo(datos) : 'Ventas e ingresos del negocio por periodo.'}
        accion={
          <Button
            variante="secundario"
            icono={<RefreshCw aria-hidden className={actualizando ? 'size-4 animate-spin' : 'size-4'} />}
            onClick={() => void queryClient.invalidateQueries({ queryKey: CLAVE_DASHBOARD })}
            disabled={actualizando}
            className="w-full sm:w-auto"
          >
            Actualizar
          </Button>
        }
      />

      <div className="mb-5">
        <SelectorPeriodo
          periodo={periodo}
          desde={desde}
          hasta={hasta}
          errorRango={errorRango}
          onCambiarPeriodo={cambiarPeriodo}
          onCambiarFechas={(cambios) => url.actualizar(cambios, { reemplazar: true })}
        />
      </div>

      {!rangoCompleto ? (
        <Card className="mb-6 p-8 text-texto-suave">
          {errorRango ?? 'Elige las fechas inicial y final para ver las ventas del rango.'}
        </Card>
      ) : (
        <div className="mb-8">
          <EstadoConsulta
            cargando={resumen.isPending}
            error={resumen.isError ? extraerMensajeError(resumen.error) : null}
            vacio={false}
            textoCargando="Calculando ventas"
            mensajeVacio={null}
            onReintentar={() => void resumen.refetch()}
          >
            {datos && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <TarjetaKpi destacada etiqueta="Total vendido" valor={formatearCOP(datos.kpis.totalVendido)} icono={Banknote} />
                  <TarjetaKpi etiqueta="Ventas" valor={String(datos.kpis.cantidadVentas)} icono={ShoppingCart} />
                  <TarjetaKpi etiqueta="Ticket promedio" valor={formatearCOP(datos.kpis.ticketPromedio)} icono={Receipt} />
                  <TarjetaKpi etiqueta="Servicios realizados" valor={String(datos.kpis.serviciosRealizados)} icono={Scissors} />
                </div>

                {datos.kpis.cantidadVentas === 0 ? (
                  <Card className="p-8 text-center text-texto-suave">
                    <p className="font-semibold text-texto">No hay ventas en este periodo</p>
                    <p className="mt-1 text-sm">Cuando se registren cobros en la caja, aquí verás sus ingresos y rankings.</p>
                  </Card>
                ) : (
                  <>
                    <GraficoEvolucion resumen={datos} />
                    <div className="grid gap-4 lg:grid-cols-2">
                      <BarrasProporcion
                        titulo="Servicios y productos"
                        vacio="Sin ingresos en este periodo."
                        filas={[
                          {
                            clave: 'servicios',
                            etiqueta: 'Servicios (incluye paquetes)',
                            valor: datos.composicion.servicios.total,
                            porcentaje: datos.composicion.servicios.porcentaje,
                            color: 'bg-marca-700',
                          },
                          {
                            clave: 'productos',
                            etiqueta: 'Productos',
                            valor: datos.composicion.productos.total,
                            porcentaje: datos.composicion.productos.porcentaje,
                            color: 'bg-acento-500',
                          },
                        ]}
                      />
                      <BarrasProporcion
                        titulo="Métodos de pago"
                        vacio="Sin pagos en este periodo."
                        filas={datos.metodosPago.map((metodo) => ({
                          clave: metodo.metodo,
                          etiqueta: ETIQUETAS_METODO_PAGO[metodo.metodo],
                          valor: metodo.total,
                          porcentaje: metodo.porcentaje,
                          detalle: `${metodo.ventas} ${metodo.ventas === 1 ? 'venta' : 'ventas'}`,
                          color: 'bg-marca-700',
                        }))}
                      />
                    </div>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <RankingLista
                        titulo="Servicios más solicitados"
                        items={datos.topServicios}
                        unidad={{ singular: 'vez', plural: 'veces' }}
                        vacio="No se vendieron servicios en este periodo."
                      />
                      <RankingLista
                        titulo="Productos más vendidos"
                        items={datos.topProductos}
                        unidad={{ singular: 'unidad', plural: 'unidades' }}
                        vacio="No se vendieron productos en este periodo."
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </EstadoConsulta>
        </div>
      )}

      <AlertasInventario />
    </>
  );
}
