import { ChevronLeft, ChevronRight, Images, MapPin, MessageCircle, PawPrint } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { urlArchivoPublico } from '../../config/env';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import type { AnimalPublico } from '../../types/adopcion.types';
import { mensajeAdopcion, resumenAnimal } from '../../utils/adopcion';
import { cn } from '../../utils/cn';
import { enlaceWhatsapp } from '../../utils/whatsapp';

interface Contacto {
  // Número normalizado del negocio y enlace a Maps; sin dato, no se muestra su botón.
  whatsapp: string | null;
  urlMapa: string | null;
}

const alt = (animal: AnimalPublico) => `${animal.nombre}, ${animal.especie === 'PERRO' ? 'perro' : 'gato'} en adopción`;

function Insignias({ animal }: { animal: AnimalPublico }) {
  // Solo lo que sí tiene: no se destacan carencias.
  const datos = [animal.vacunado && 'Vacunado', animal.esterilizado && 'Esterilizado'].filter(
    (dato): dato is string => Boolean(dato),
  );
  if (datos.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {datos.map((dato) => (
        <li key={dato} className="rounded-full bg-marca-50 px-3 py-1 text-xs font-semibold text-marca-700">
          {dato}
        </li>
      ))}
    </ul>
  );
}

function Botones({ animal, whatsapp, urlMapa }: Contacto & { animal: AnimalPublico }) {
  const base =
    'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-colors';
  return (
    <>
      {urlMapa && (
        <a
          href={urlMapa}
          target="_blank"
          rel="noreferrer"
          className={cn(base, 'border border-marca-100 text-marca-700 hover:border-marca-700 hover:bg-marca-50')}
        >
          <MapPin aria-hidden className="size-4" />
          Cómo llegar
        </a>
      )}
      {whatsapp && (
        <a
          href={enlaceWhatsapp(whatsapp, mensajeAdopcion(animal.nombre))}
          target="_blank"
          rel="noreferrer"
          className={cn(base, 'bg-marca-700 text-white hover:bg-marca-800')}
        >
          <MessageCircle aria-hidden className="size-4" />
          Preguntar por WhatsApp
        </a>
      )}
    </>
  );
}

type DetalleProps = Contacto & { animal: AnimalPublico; direccion: string | null; onCerrar: () => void };

function DetalleAnimal({ animal, whatsapp, urlMapa, direccion, onCerrar }: DetalleProps) {
  const [indice, setIndice] = useState(0);
  const total = animal.imagenes.length;
  const actual = animal.imagenes[indice];
  const girar = (paso: number) => setIndice((valor) => (valor + paso + total) % total);
  const flecha =
    'absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-superficie text-marca-700 shadow-suave hover:bg-marca-50';

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={animal.nombre}
      descripcion={`${resumenAnimal(animal)} · ${animal.edadAproximada}`}
      tamano="lg"
      pie={whatsapp || urlMapa ? <Botones animal={animal} whatsapp={whatsapp} urlMapa={urlMapa} /> : undefined}
    >
      <div
        className="flex flex-col gap-4"
        onKeyDown={(evento) => {
          if (total > 1 && evento.key === 'ArrowLeft') girar(-1);
          if (total > 1 && evento.key === 'ArrowRight') girar(1);
        }}
      >
        {actual && (
          <div className="relative flex h-72 shrink-0 items-center justify-center overflow-hidden rounded-control bg-fondo sm:h-96">
            <img
              key={actual}
              src={urlArchivoPublico(actual)}
              alt={`${alt(animal)}, foto ${indice + 1} de ${total}`}
              className="size-full object-contain motion-safe:animate-aparecer"
            />
            {total > 1 && (
              <>
                <button type="button" aria-label="Foto anterior" onClick={() => girar(-1)} className={cn(flecha, 'left-2')}>
                  <ChevronLeft aria-hidden className="size-5" />
                </button>
                <button type="button" aria-label="Foto siguiente" onClick={() => girar(1)} className={cn(flecha, 'right-2')}>
                  <ChevronRight aria-hidden className="size-5" />
                </button>
              </>
            )}
          </div>
        )}
        {total > 1 && (
          <ul className="flex shrink-0 gap-2 overflow-x-auto p-1">
            {animal.imagenes.map((imagen, posicion) => (
              <li key={imagen} className="shrink-0">
                <button
                  type="button"
                  aria-label={`Ver foto ${posicion + 1}`}
                  aria-current={posicion === indice}
                  onClick={() => setIndice(posicion)}
                  className={cn(
                    'block size-14 overflow-hidden rounded-control border-2',
                    posicion === indice ? 'border-marca-700' : 'border-transparent opacity-70 hover:opacity-100',
                  )}
                >
                  <img src={urlArchivoPublico(imagen)} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {animal.raza && <p className="text-sm font-semibold text-texto">Raza: {animal.raza}</p>}
        <Insignias animal={animal} />
        <p className="text-base break-words whitespace-pre-line text-texto-suave">{animal.descripcion}</p>
        {direccion && (
          <p className="text-sm text-texto">
            <span className="font-semibold">Visítanos:</span> {direccion}
          </p>
        )}
      </div>
    </Modal>
  );
}

interface AdopcionPublicaProps extends Contacto {
  animales: AnimalPublico[];
  direccion: string | null;
}

export function AdopcionPublica({ animales, whatsapp, urlMapa, direccion }: AdopcionPublicaProps) {
  const revelar = useAnimacionEntrada<HTMLUListElement>();
  const [abierto, setAbierto] = useState<AnimalPublico | null>(null);

  return (
    <>
      <ul ref={revelar} data-revelar-grupo className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {animales.map((animal) => {
          const portada = animal.imagenes[0];
          return (
            <li key={animal.id}>
              <article className="flex h-full flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-suave transition duration-300 hover:border-marca-100 hover:shadow-lg hover:shadow-marca-700/10 motion-safe:hover:-translate-y-1">
                <button
                  type="button"
                  aria-label={`Ver fotos y datos de ${animal.nombre}`}
                  onClick={() => setAbierto(animal)}
                  className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-marca-50 text-marca-700"
                >
                  {portada ? (
                    <img src={urlArchivoPublico(portada)} alt={alt(animal)} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <PawPrint aria-hidden className="size-14" />
                  )}
                  {animal.imagenes.length > 1 && (
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-superficie px-3 py-1 text-xs font-semibold shadow-suave">
                      <Images aria-hidden className="size-3.5" />
                      {animal.imagenes.length} fotos
                    </span>
                  )}
                </button>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-xl font-bold break-words text-texto">{animal.nombre}</h2>
                    <p className="text-sm text-texto-suave">
                      {resumenAnimal(animal)} · {animal.edadAproximada}
                    </p>
                  </div>
                  <Insignias animal={animal} />
                  <p className="line-clamp-2 text-sm break-words text-texto-suave">{animal.descripcion}</p>
                  <button
                    type="button"
                    onClick={() => setAbierto(animal)}
                    className="mt-auto self-start text-sm font-semibold text-marca-700 underline-offset-2 hover:underline"
                  >
                    Conocer más
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      {abierto && (
        <DetalleAnimal
          animal={abierto}
          whatsapp={whatsapp}
          urlMapa={urlMapa}
          direccion={direccion}
          onCerrar={() => setAbierto(null)}
        />
      )}
    </>
  );
}
