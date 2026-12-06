import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { urlArchivoPublico } from '../config/env';
import { cn } from '../utils/cn';

interface MiniaturaCatalogoProps {
  nombre: string;
  imagenUrl: string | null;
  // Icono del marcador cuando no hay imagen.
  icono: LucideIcon;
  // "servicio" o "paquete", para el texto alternativo.
  elemento: string;
  className?: string;
}

// Imagen de un elemento del catálogo o un marcador limpio si no tiene (o si la imagen no carga).
export function MiniaturaCatalogo({ nombre, imagenUrl, icono: Icono, elemento, className }: MiniaturaCatalogoProps) {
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
          alt={`Imagen del ${elemento} ${nombre}`}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFallo(imagenUrl)}
        />
      ) : (
        <Icono aria-hidden className="size-5 text-marca-700/60" />
      )}
    </div>
  );
}
