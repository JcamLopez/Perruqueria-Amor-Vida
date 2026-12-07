import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';

export interface FilaProporcion {
  clave: string;
  etiqueta: string;
  valor: number;
  porcentaje: number;
  detalle?: string;
  // Clase de color de relleno (token del tema).
  color: string;
}

interface BarrasProporcionProps {
  titulo: string;
  filas: FilaProporcion[];
  vacio: string;
}

// Comparativo de participación: una barra horizontal por fila, con su monto y porcentaje en texto.
export function BarrasProporcion({ titulo, filas, vacio }: BarrasProporcionProps) {
  return (
    <Card className="flex flex-col gap-4 p-4">
      <h2 className="text-base font-bold text-texto">{titulo}</h2>
      {filas.length === 0 ? (
        <p className="text-sm text-texto-suave">{vacio}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {filas.map((fila) => (
            <li key={fila.clave} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium text-texto">
                  <span aria-hidden className={cn('size-3 shrink-0 rounded-sm', fila.color)} />
                  {fila.etiqueta}
                </span>
                <span className="text-sm font-semibold text-texto tabular-nums">{formatearCOP(fila.valor)}</span>
              </div>
              <div
                role="progressbar"
                aria-label={`${fila.etiqueta}: ${fila.porcentaje}%`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={fila.porcentaje}
                className="h-2.5 w-full overflow-hidden rounded-full bg-marca-50"
              >
                <div className={cn('h-full rounded-full', fila.color)} style={{ width: `${fila.porcentaje}%` }} />
              </div>
              <p className="text-xs text-texto-suave tabular-nums">
                {fila.porcentaje.toLocaleString('es-CO')} %{fila.detalle && ` · ${fila.detalle}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
