import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Card } from '../../components/ui/Card';
import { ETIQUETAS_ALERTA } from '../../config/dashboard';
import { PERMISOS } from '../../config/permisos';
import { useAlertasInventario } from '../../hooks/useDashboard';
import { useAlgunPermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { ProductoAlerta, TipoAlertaInventario } from '../../types/dashboard.types';
import { cn } from '../../utils/cn';
import { formatearFechaCalendario } from '../../utils/fechas';

const ORDEN: TipoAlertaInventario[] = ['sinStock', 'stockBajo', 'proximosAVencer', 'vencidos'];
const VISIBLES_POR_ALERTA = 5;

function detalleProducto(tipo: TipoAlertaInventario, producto: ProductoAlerta): string {
  if (tipo === 'proximosAVencer' || tipo === 'vencidos') {
    const vence = producto.fechaVencimiento ? formatearFechaCalendario(producto.fechaVencimiento) : 'sin fecha';
    return `${tipo === 'vencidos' ? 'Venció' : 'Vence'} el ${vence} · ${producto.stockActual} en stock`;
  }
  return `${producto.stockActual} en stock · mínimo ${producto.stockMinimo}`;
}

// Estado actual del inventario: no depende del periodo elegido.
export function AlertasInventario() {
  const consulta = useAlertasInventario();
  const puedeAbrirProductos = useAlgunPermiso([PERMISOS.productosVer, PERMISOS.productosGestionar]);
  const datos = consulta.data;
  const hayAlertas = datos ? ORDEN.some((tipo) => datos[tipo].total > 0) : false;

  return (
    <section aria-labelledby="titulo-alertas" className="flex flex-col gap-3">
      <h2 id="titulo-alertas" className="text-base font-bold text-texto">
        Alertas de inventario
      </h2>
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={false}
        textoCargando="Revisando inventario"
        mensajeVacio={null}
        onReintentar={() => void consulta.refetch()}
      >
        {datos && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {ORDEN.map((tipo) => {
                const { titulo, critica, ayuda } = ETIQUETAS_ALERTA[tipo];
                const total = datos[tipo].total;
                return (
                  <Card key={tipo} className="flex flex-col gap-1 p-4">
                    <span className="text-sm text-texto-suave">{titulo}</span>
                    <span
                      className={cn(
                        'text-2xl font-bold tabular-nums',
                        total > 0 && critica ? 'text-peligro' : 'text-texto',
                      )}
                    >
                      {total}
                    </span>
                    <span className="text-xs text-texto-suave">{ayuda}</span>
                  </Card>
                );
              })}
            </div>

            {!hayAlertas ? (
              <Card className="flex items-center gap-3 p-4 text-sm text-texto">
                <CircleCheck aria-hidden className="size-5 shrink-0 text-exito" />
                El inventario está al día: no hay productos agotados, con stock bajo ni por vencer.
              </Card>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {ORDEN.filter((tipo) => datos[tipo].total > 0).map((tipo) => {
                  const { titulo, critica } = ETIQUETAS_ALERTA[tipo];
                  const grupo = datos[tipo];
                  const visibles = grupo.productos.slice(0, VISIBLES_POR_ALERTA);
                  return (
                    <Card key={tipo} className="flex flex-col gap-3 p-4">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-texto">
                        <TriangleAlert
                          aria-hidden
                          className={cn('size-4 shrink-0', critica ? 'text-peligro' : 'text-marca-700')}
                        />
                        {titulo} ({grupo.total})
                      </h3>
                      <ul className="flex flex-col divide-y divide-borde">
                        {visibles.map((producto) => (
                          <li key={producto.id} className="flex flex-col py-2 first:pt-0 last:pb-0">
                            <span className="text-sm font-medium text-texto">{producto.nombre}</span>
                            <span className="text-xs text-texto-suave tabular-nums">
                              {producto.categoria} · {detalleProducto(tipo, producto)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {puedeAbrirProductos && (
                        <Link
                          to={`/panel/productos?alerta=${tipo}`}
                          className="text-sm font-semibold text-marca-700 hover:underline"
                        >
                          {grupo.total > visibles.length
                            ? `Ver los ${grupo.total} productos y gestionarlos`
                            : 'Gestionar en Productos'}
                        </Link>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </EstadoConsulta>
    </section>
  );
}
