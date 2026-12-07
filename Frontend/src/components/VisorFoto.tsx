import { FotoPrivada } from './FotoPrivada';
import { Modal } from './ui/Modal';

interface VisorFotoProps {
  url: string | null;
  titulo: string;
  alt: string;
  onCerrar: () => void;
}

// Foto privada ampliada (el modal ocupa toda la pantalla en móvil).
export function VisorFoto({ url, titulo, alt, onCerrar }: VisorFotoProps) {
  return (
    <Modal abierto={url !== null} onCerrar={onCerrar} titulo={titulo} tamano="lg">
      <FotoPrivada
        url={url}
        alt={alt}
        className="min-h-64 w-full items-center justify-center rounded-control bg-fondo"
        claseImagen="h-auto max-h-[70dvh] w-auto max-w-full object-contain"
      />
    </Modal>
  );
}
