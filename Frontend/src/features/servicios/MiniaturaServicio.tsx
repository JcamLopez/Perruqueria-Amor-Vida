import { Scissors } from 'lucide-react';
import { useState } from 'react';
import { urlArchivoPublico } from '../../config/env';
import { cn } from '../../utils/cn';

interface MiniaturaServicioProps {
  nombre: string;
  imagenUrl: string | null;
  className?: string;
}

// Imagen del servicio o un marcador limpio si no tiene (o si la imagen no carga).
export function MiniaturaServicio({ nombre, imagenUrl, className }: MiniaturaServicioProps) {
  const [fallo, setFallo] = useState<string | null>(null);
  const mostrarImagen = imagenUrl !== null && fallo !== imagenUrl;

  return (
    <div
      className={cn(
        'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-control border border-borde bg-marca-50',
        className,
      )}
    >
      {mostrarImagen ? (
        <img
          src={urlArchivoPublico(imagenUrl)}
          alt={`Imagen del servicio ${nombre}`}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFallo(imagenUrl)}
        />
      ) : (
        <Scissors aria-hidden className="size-5 text-marca-700/60" />
      )}
    </div>
  );
}
