import { ImageOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { useFotoPrivada } from '../hooks/useFotos';
import { cn } from '../utils/cn';

interface FotoPrivadaProps {
  url: string | null;
  alt: string;
  // Clases del contenedor (tamaño y forma).
  className?: string;
  // Clases de la imagen (por defecto recorta para llenar el contenedor).
  claseImagen?: string;
  // Lo que se muestra cuando no hay foto.
  sinFoto?: ReactNode;
}

// Muestra una foto privada pedida con la sesión, con estados de carga, error y vacío.
export function FotoPrivada({ url, alt, className, claseImagen, sinFoto }: FotoPrivadaProps) {
  const { src, cargando, error } = useFotoPrivada(url);

  let contenido: ReactNode;
  if (url === null) {
    contenido = sinFoto;
  } else if (error) {
    contenido = (
      <span className="flex size-full items-center justify-center text-texto-suave" title="No se pudo cargar la foto">
        <ImageOff aria-hidden className="size-1/3 max-h-8 max-w-8" />
        <span className="sr-only">No se pudo cargar la foto</span>
      </span>
    );
  } else if (cargando || !src) {
    contenido = <span aria-hidden className="block size-full animate-pulse bg-marca-50" />;
  } else {
    contenido = <img src={src} alt={alt} className={cn('size-full object-cover', claseImagen)} />;
  }

  return <span className={cn('flex shrink-0 overflow-hidden bg-marca-50', className)}>{contenido}</span>;
}
