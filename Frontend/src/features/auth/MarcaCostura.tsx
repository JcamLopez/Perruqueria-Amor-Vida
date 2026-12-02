import { Logo } from '../../components/ui/Logo';
import { cn } from '../../utils/cn';

interface MarcaCosturaProps {
  className?: string;
}

const PUNTEADO = {
  stroke: 'currentColor',
  strokeWidth: 5,
  strokeLinecap: 'round',
  strokeDasharray: '0.1 15',
  fill: 'none',
} as const;

// Firma visual: el logo abrazado por la "costura punteada" que remata en el corazón-nariz,
// el mismo gesto que dibuja el logo alrededor del nombre.
export function MarcaCostura({ className }: MarcaCosturaProps) {
  return (
    <div className={cn('mx-auto flex w-full max-w-[26rem] flex-col items-center text-acento-500', className)}>
      <svg aria-hidden viewBox="0 0 400 56" className="-mb-3 w-[88%] overflow-visible">
        <path d="M 6 54 Q 200 -30 394 54" {...PUNTEADO} opacity="0.6" />
      </svg>
      <div className="relative w-full rounded-tarjeta bg-superficie px-4 py-3 shadow-suave ring-1 ring-borde">
        <Logo />
      </div>
      <svg aria-hidden viewBox="0 0 400 64" className="-mt-2 w-[78%] overflow-visible">
        <path d="M 6 4 Q 200 92 394 4" {...PUNTEADO} opacity="0.6" />
        <path
          d="M 200 60 c -10 -8 -18 -13 -18 -21 a 8.5 8.5 0 0 1 18 -3.5 a 8.5 8.5 0 0 1 18 3.5 c 0 8 -8 13 -18 21 z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
