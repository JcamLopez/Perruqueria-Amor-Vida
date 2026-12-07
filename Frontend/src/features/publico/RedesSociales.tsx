import type { ComponentType, SVGProps } from 'react';
import { IconoFacebook, IconoInstagram, IconoTiktok } from '../../components/IconosMarca';
import type { Negocio } from '../../types/negocio.types';
import { cn } from '../../utils/cn';

export type RedesNegocio = Pick<Negocio, 'instagramUrl' | 'facebookUrl' | 'tiktokUrl'>;

interface Red {
  url: string;
  nombre: string;
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
}

export function redesConfiguradas(redes: RedesNegocio | undefined): Red[] {
  if (!redes) return [];
  const todas: Array<Red | null> = [
    redes.instagramUrl ? { url: redes.instagramUrl, nombre: 'Instagram', Icono: IconoInstagram } : null,
    redes.facebookUrl ? { url: redes.facebookUrl, nombre: 'Facebook', Icono: IconoFacebook } : null,
    redes.tiktokUrl ? { url: redes.tiktokUrl, nombre: 'TikTok', Icono: IconoTiktok } : null,
  ];
  return todas.filter((red): red is Red => red !== null);
}

// Íconos solo de las redes con enlace; abren en pestaña nueva.
export function RedesSociales({ redes, nombre, className }: { redes: RedesNegocio; nombre: string; className?: string }) {
  const lista = redesConfiguradas(redes);
  if (lista.length === 0) return null;
  return (
    <ul className={cn('flex items-center gap-2', className)} aria-label={`Redes sociales de ${nombre}`}>
      {lista.map(({ url, nombre: red, Icono }) => (
        <li key={red}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${nombre} en ${red} (se abre en una pestaña nueva)`}
            className="flex size-11 items-center justify-center rounded-full border border-borde bg-superficie text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
          >
            <Icono className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
