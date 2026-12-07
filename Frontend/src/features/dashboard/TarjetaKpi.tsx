import type { LucideIcon } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';

interface TarjetaKpiProps {
  etiqueta: string;
  valor: string;
  icono: LucideIcon;
  // La tarjeta principal (total vendido) ocupa más espacio y se destaca.
  destacada?: boolean;
  nota?: string;
}

export function TarjetaKpi({ etiqueta, valor, icono: Icono, destacada = false, nota }: TarjetaKpiProps) {
  return (
    <Card className={cn('flex min-w-0 flex-col gap-2 p-4', destacada && 'col-span-2 lg:col-span-1')}>
      <div className="flex min-w-0 items-center gap-2 text-sm text-texto-suave">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marca-50 text-marca-700">
          <Icono aria-hidden className="size-4" />
        </span>
        {etiqueta}
      </div>
      <p className={cn('font-bold tracking-tight text-texto tabular-nums', destacada ? 'text-3xl text-marca-700' : 'text-xl sm:text-2xl')}>
        {valor}
      </p>
      {nota && <p className="text-xs text-texto-suave">{nota}</p>}
    </Card>
  );
}
