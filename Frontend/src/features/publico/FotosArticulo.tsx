import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { urlArchivoPublico } from '../../config/env';

// Fotos adicionales del artículo; al tocar una se ve completa.
export function FotosArticulo({ titulo, imagenes }: { titulo: string; imagenes: string[] }) {
  const [abierta, setAbierta] = useState<number | null>(null);
  if (imagenes.length === 0) return null;
  const alt = (indice: number) => `Foto ${indice + 1} de ${imagenes.length}: ${titulo}`;

  return (
    <section aria-label="Fotos del artículo">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {imagenes.map((url, indice) => (
          <li key={url}>
            <button
              type="button"
              onClick={() => setAbierta(indice)}
              aria-label={`Ampliar foto ${indice + 1}`}
              className="group block aspect-square w-full overflow-hidden rounded-control bg-marca-50"
            >
              <img
                src={urlArchivoPublico(url)}
                alt={alt(indice)}
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
      {abierta !== null && (
        <Modal abierto onCerrar={() => setAbierta(null)} titulo={`Foto ${abierta + 1} de ${imagenes.length}`} tamano="lg">
          <img
            src={urlArchivoPublico(imagenes[abierta] ?? '')}
            alt={alt(abierta)}
            className="mx-auto max-h-[70dvh] w-auto rounded-control object-contain"
          />
        </Modal>
      )}
    </section>
  );
}
