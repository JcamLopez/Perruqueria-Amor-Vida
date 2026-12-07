import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';

interface ResumenAhorroProps {
  cantidad: number;
  sumaIndividual: number;
  // null mientras el precio del paquete no sea válido.
  precioPaquete: number | null;
}

function textoDiferencia(ahorro: number, sumaIndividual: number): string {
  if (ahorro > 0) return `${formatearCOP(ahorro)} (${Math.round((ahorro / sumaIndividual) * 100)} %)`;
  return ahorro === 0 ? 'Cuesta lo mismo' : `Cuesta ${formatearCOP(-ahorro)} más`;
}

// Vista en vivo del formulario, solo informativa: el comparativo oficial lo calcula el Backend.
export function ResumenAhorro({ cantidad, sumaIndividual, precioPaquete }: ResumenAhorroProps) {
  // Se resta en centavos para evitar errores de coma flotante.
  const ahorro =
    precioPaquete === null ? null : (Math.round(sumaIndividual * 100) - Math.round(precioPaquete * 100)) / 100;

  return (
    <dl
      aria-live="polite"
      className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-control border border-borde bg-fondo px-4 py-3 text-sm tabular-nums"
    >
      <dt className="text-texto-suave">
        Suma individual ({cantidad} {cantidad === 1 ? 'servicio' : 'servicios'})
      </dt>
      <dd className="text-right text-texto">{formatearCOP(sumaIndividual)}</dd>
      <dt className="text-texto-suave">Precio especial del paquete</dt>
      <dd className="text-right font-semibold text-texto">
        {precioPaquete === null ? 'Sin definir' : formatearCOP(precioPaquete)}
      </dd>
      {ahorro !== null && cantidad > 0 && (
        <>
          <dt className="border-t border-borde pt-1.5 text-texto-suave">
            {ahorro > 0 ? 'Ahorro para el cliente' : 'Sin ahorro'}
          </dt>
          <dd
            className={cn(
              'border-t border-borde pt-1.5 text-right font-semibold',
              ahorro > 0 ? 'text-exito' : 'text-texto',
            )}
          >
            {textoDiferencia(ahorro, sumaIndividual)}
          </dd>
        </>
      )}
    </dl>
  );
}
