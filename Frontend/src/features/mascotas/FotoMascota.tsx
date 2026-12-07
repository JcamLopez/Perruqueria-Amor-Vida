import { FotoPrivada } from '../../components/FotoPrivada';
import type { Especie } from '../../types/mascotas.types';
import { cn } from '../../utils/cn';
import { IconoEspecie } from './BadgesMascota';

interface FotoMascotaProps {
  mascota: { nombre: string; especie: Especie; fotoUrl: string | null };
  // Tamaño y forma del avatar (por defecto, círculo pequeño).
  className?: string;
  claseIcono?: string;
}

// Avatar de la mascota: su foto privada o, si no tiene, el ícono de la especie.
export function FotoMascota({ mascota, className, claseIcono }: FotoMascotaProps) {
  return (
    <FotoPrivada
      url={mascota.fotoUrl}
      alt={`Foto de ${mascota.nombre}`}
      className={cn('size-10 rounded-full', className)}
      sinFoto={
        <span className="flex size-full items-center justify-center text-marca-700">
          <IconoEspecie especie={mascota.especie} className={cn('size-1/2', claseIcono)} />
        </span>
      }
    />
  );
}
