import { useId, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { useAnchoElemento } from '../../hooks/useAnchoElemento';
import type { ResumenDashboard } from '../../types/dashboard.types';
import { formatearCOP, formatearCOPCompacto } from '../../utils/moneda';
import { etiquetaDetalle, etiquetaEje, TEXTO_GRANULARIDAD } from './formatoDashboard';

const ALTO = 260;
const MARGEN = { izquierda: 62, derecha: 8, arriba: 10, abajo: 28 };
const DIVISIONES = 4;

// Máximo "redondo" del eje vertical (1, 2, 2,5, 5 o 10 por una potencia de diez).
function maximoEje(maximo: number): number {
  if (maximo <= 0) return 1;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  return ([1, 2, 2.5, 5, 10].map((factor) => factor * potencia).find((valor) => valor >= maximo) ?? maximo);
}

export function GraficoEvolucion({ resumen }: { resumen: ResumenDashboard }) {
  const idTitulo = useId();
  const { referencia, ancho } = useAnchoElemento<HTMLDivElement>();
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const { serie, granularidad, periodo } = resumen;

  const anchoGrafico = Math.max(ancho, 240);
  const anchoUtil = anchoGrafico - MARGEN.izquierda - MARGEN.derecha;
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
  const tope = maximoEje(Math.max(...serie.map((punto) => punto.total), 0));
  const banda = anchoUtil / serie.length;
  const anchoBarra = Math.max(2, Math.min(banda * 0.7, 40));
  // Se muestran solo las etiquetas que caben sin encimarse.
  const salto = Math.max(1, Math.ceil(38 / banda));
  const conAnios = granularidad === 'mes' && serie.length > 12;
  const y = (valor: number) => MARGEN.arriba + altoUtil - (valor / tope) * altoUtil;
  const elegido = seleccion === null ? undefined : serie[seleccion];

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 id={idTitulo} className="text-base font-bold text-texto">
          Evolución de ingresos <span className="font-normal text-texto-suave">({TEXTO_GRANULARIDAD[granularidad]})</span>
        </h2>
        <ul className="flex gap-4 text-sm text-texto-suave">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-marca-700" />
            Servicios
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-acento-500" />
            Productos
          </li>
        </ul>
      </div>

      <p className="min-h-10 text-sm text-texto tabular-nums" aria-live="polite">
        {elegido ? (
          <>
            <span className="font-semibold">{etiquetaDetalle(elegido.clave, granularidad)}</span>
            <br />
            Servicios {formatearCOP(elegido.servicios)} · Productos {formatearCOP(elegido.productos)} ·{' '}
            <span className="font-semibold">Total {formatearCOP(elegido.total)}</span>
          </>
        ) : (
          <span className="text-texto-suave">Toca o pasa el cursor sobre una barra para ver su detalle.</span>
        )}
      </p>

      <div ref={referencia} className="w-full min-w-0 overflow-hidden">
        <svg
          className="block"
          width={anchoGrafico}
          height={ALTO}
          viewBox={`0 0 ${anchoGrafico} ${ALTO}`}
          role="img"
          aria-labelledby={idTitulo}
          onPointerLeave={() => setSeleccion(null)}
        >
          {Array.from({ length: DIVISIONES + 1 }, (_, indice) => {
            const valor = (tope / DIVISIONES) * indice;
            return (
              <g key={indice}>
                <line x1={MARGEN.izquierda} x2={anchoGrafico - MARGEN.derecha} y1={y(valor)} y2={y(valor)} className="stroke-borde" />
                <text x={MARGEN.izquierda - 8} y={y(valor) + 4} textAnchor="end" className="fill-texto-suave text-[11px] tabular-nums">
                  {indice === 0 ? '0' : formatearCOPCompacto(valor)}
                </text>
              </g>
            );
          })}

          {serie.map((punto, indice) => {
            const x = MARGEN.izquierda + banda * indice;
            const centro = x + banda / 2;
            const altoServicios = (punto.servicios / tope) * altoUtil;
            const altoProductos = (punto.productos / tope) * altoUtil;
            return (
              <g key={punto.clave}>
                {seleccion === indice && (
                  <rect x={x} y={MARGEN.arriba} width={banda} height={altoUtil} className="fill-marca-50" />
                )}
                <rect
                  x={centro - anchoBarra / 2}
                  y={y(0) - altoServicios}
                  width={anchoBarra}
                  height={altoServicios}
                  className="fill-marca-700"
                />
                <rect
                  x={centro - anchoBarra / 2}
                  y={y(0) - altoServicios - altoProductos}
                  width={anchoBarra}
                  height={altoProductos}
                  className="fill-acento-500"
                />
                {indice % salto === 0 && (
                  <text x={centro} y={ALTO - 8} textAnchor="middle" className="fill-texto-suave text-[11px]">
                    {etiquetaEje(punto.clave, granularidad, periodo, conAnios)}
                  </text>
                )}
                <rect
                  x={x}
                  y={MARGEN.arriba}
                  width={banda}
                  height={altoUtil}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${etiquetaDetalle(punto.clave, granularidad)}: total ${formatearCOP(punto.total)}`}
                  className="cursor-pointer outline-none focus-visible:stroke-acento-500 focus-visible:stroke-2"
                  onPointerEnter={() => setSeleccion(indice)}
                  onClick={() => setSeleccion(indice)}
                  onFocus={() => setSeleccion(indice)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </Card>
  );
}
