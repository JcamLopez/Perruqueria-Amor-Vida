import { cn } from '../../utils/cn';

interface LogoProps {
  className?: string;
}

// El JPEG original (739×249) trae una franja morada en el borde izquierdo y una gris en el derecho.
// Se recortan con un contenedor que oculta esos márgenes sin alterar el archivo.
const RECORTE_IZQUIERDO = 0.016;
const RECORTE_DERECHO = 0.042;
const ANCHO_VISIBLE = 1 - RECORTE_IZQUIERDO - RECORTE_DERECHO;

// El logo tiene fondo blanco: siempre se coloca sobre superficie blanca.
export function Logo({ className }: LogoProps) {
  return (
    <div
      className={cn('relative w-full overflow-hidden', className)}
      style={{ aspectRatio: `${739 * ANCHO_VISIBLE} / 249` }}
    >
      <img
        src="/Logo.jpeg"
        alt="Perruquería Amor y Vida"
        width={739}
        height={249}
        className="absolute top-0 h-full max-w-none"
        style={{
          width: `${100 / ANCHO_VISIBLE}%`,
          left: `${-(RECORTE_IZQUIERDO / ANCHO_VISIBLE) * 100}%`,
        }}
      />
    </div>
  );
}
