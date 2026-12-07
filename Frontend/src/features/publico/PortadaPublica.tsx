import { Gift, Heart, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import type { CatalogoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';

interface PortadaPublicaProps {
  nombre: string;
  ciudad: string | null;
  descripcion: string | null;
  catalogo: CatalogoPublico | undefined;
  whatsapp: string | null;
}

interface FotoMosaico {
  src: string;
  alt: string;
}

// Hasta tres fotos reales del catálogo para el mosaico de la portada.
function fotosDelCatalogo(catalogo: CatalogoPublico | undefined): FotoMosaico[] {
  if (!catalogo) return [];
  return [
    ...catalogo.servicios.map((item) => ({ item, alt: `Servicio de ${item.nombre} para mascotas` })),
    ...catalogo.paquetes.map((item) => ({ item, alt: `Paquete ${item.nombre} para mascotas` })),
    ...catalogo.productos.map((item) => ({ item, alt: `${item.nombre}, producto para mascotas` })),
  ]
    .filter(({ item }) => item.imagenUrl)
    .slice(0, 3)
    .map(({ item, alt }) => ({ src: item.imagenUrl ?? '', alt }));
}

function Mosaico({ fotos, nombre }: { fotos: FotoMosaico[]; nombre: string }) {
  if (fotos.length === 0) {
    // Respaldo: el logo siempre sobre superficie blanca, con la firma visual.
    return (
      <div className="relative mx-auto flex w-full max-w-md flex-col items-center gap-6 rounded-modal border border-borde bg-superficie p-8 shadow-suave sm:p-10">
        <img src="/Logo.jpeg" alt={`${nombre}, estética para perros y gatos`} width={739} height={249} className="h-auto w-full" />
        <span aria-hidden className="costura w-32" />
        <p className="flex items-center gap-2 text-sm font-semibold text-marca-700">
          <Heart aria-hidden className="size-4 fill-acento-500 text-acento-500" />
          Baño, peluquería y mimos para tu mascota
        </p>
      </div>
    );
  }
  return (
    <div
      className={cn(
        'grid w-full gap-3 sm:gap-4',
        fotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
        fotos.length === 3 && 'grid-rows-2',
      )}
    >
      {fotos.map((foto, indice) => (
        <div
          key={foto.src}
          className={cn(
            'group overflow-hidden rounded-tarjeta border-4 border-superficie bg-marca-50 shadow-suave',
            fotos.length === 3 && indice === 0 ? 'row-span-2' : 'aspect-[4/3]',
          )}
        >
          <img
            src={foto.src}
            alt={foto.alt}
            decoding="async"
            className="size-full object-cover transition duration-500 motion-safe:group-hover:scale-105"
          />
        </div>
      ))}
    </div>
  );
}

export function PortadaPublica({ nombre, ciudad, descripcion, catalogo, whatsapp }: PortadaPublicaProps) {
  const hayPremios = (catalogo?.campanas.length ?? 0) > 0;
  const confianza = [
    { icono: Heart, texto: 'Atención con amor' },
    { icono: ShieldCheck, texto: 'Productos de calidad' },
    ...(hayPremios ? [{ icono: Gift, texto: 'Programa de premios' }] : []),
  ];

  return (
    <section className="bg-crema">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:py-24">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-marca-100 bg-superficie px-4 py-1.5 text-sm font-semibold text-marca-700">
            <Sparkles aria-hidden className="size-4" />
            {ciudad ? `Tu spa de mascotas en ${ciudad}` : 'Peluquería y spa para mascotas'}
          </p>
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-texto sm:text-5xl lg:text-6xl">
            Peluquería y spa con amor para tus <span className="text-marca-700">perros y gatos</span>
          </h1>
          <p className="max-w-xl text-lg text-texto-suave">
            {descripcion ?? 'Baño, peluquería, estética y productos para tu mascota, con todo el cariño.'}
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                data-whatsapp-visible
                className="destello relative inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full whitespace-nowrap bg-marca-700 px-6 text-base font-semibold text-white shadow-lg shadow-marca-700/20 transition hover:bg-marca-800 motion-safe:hover:-translate-y-0.5"
              >
                <MessageCircle aria-hidden className="size-5" />
                Agendar por WhatsApp
              </a>
            )}
            <a
              href="#premios"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full whitespace-nowrap border border-marca-100 bg-superficie px-6 text-base font-semibold text-marca-700 transition hover:border-marca-700 hover:bg-marca-50"
            >
              <Gift aria-hidden className="size-5" />
              Consultar mis premios
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
            {confianza.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-2 text-sm font-medium text-texto">
                <span className="flex size-7 items-center justify-center rounded-full bg-marca-50 text-marca-700">
                  <Icono aria-hidden className="size-4" />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <Mosaico fotos={fotosDelCatalogo(catalogo)} nombre={nombre} />
        </div>
      </div>
    </section>
  );
}
