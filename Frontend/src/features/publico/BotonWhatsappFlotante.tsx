import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '../../utils/cn';

// Botón flotante de WhatsApp. Se oculta cuando ya hay otro botón de WhatsApp a la vista
// (marcado con data-whatsapp-visible) para no tapar contenido en el celular.
export function BotonWhatsappFlotante({ enlace }: { enlace: string }) {
  const [oculto, setOculto] = useState(true);

  useEffect(() => {
    const visibles = new Set<Element>();
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) visibles.add(entrada.target);
          else visibles.delete(entrada.target);
        }
        setOculto(visibles.size > 0);
      },
      // Se ignora la franja de la barra superior: su botón no cuenta como "a la vista".
      { rootMargin: '-72px 0px 0px 0px' },
    );
    document.querySelectorAll('main [data-whatsapp-visible]').forEach((elemento) => observador.observe(elemento));
    return () => observador.disconnect();
  }, [enlace]);

  return (
    <a
      href={enlace}
      target="_blank"
      rel="noreferrer"
      aria-label="Escribir por WhatsApp"
      aria-hidden={oculto}
      tabIndex={oculto ? -1 : undefined}
      className={cn(
        'destello fixed right-4 bottom-4 z-30 flex size-14 items-center justify-center rounded-full bg-marca-700 text-white shadow-lg shadow-marca-700/30 ring-4 ring-superficie transition duration-300 hover:bg-marca-800 sm:right-6 sm:bottom-6',
        oculto ? 'pointer-events-none translate-y-4 opacity-0' : 'translate-y-0 opacity-100',
      )}
    >
      <MessageCircle aria-hidden className="size-6" />
    </a>
  );
}
