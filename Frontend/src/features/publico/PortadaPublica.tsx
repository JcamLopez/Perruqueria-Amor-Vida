import { Fragment } from 'react';
import { Gift, Heart, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import type { CatalogoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { CifrasClave } from './CifrasClave';
import { CintaCinetica } from './CintaCinetica';
import { LogoParticulas } from './LogoParticulas';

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

// El logo siempre sobre superficie blanca, con la firma visual.
function TarjetaLogo({ nombre }: { nombre: string }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-modal border border-borde bg-superficie p-6 shadow-suave sm:gap-6 sm:p-10 lg:max-w-none">
      <LogoParticulas alt={`${nombre}, estética para perros y gatos`} />
      <span aria-hidden className="costura w-32" />
      <p className="text-center text-sm font-semibold text-balance text-marca-700">
        <Heart aria-hidden className="mr-2 inline size-4 align-text-bottom fill-acento-500 text-acento-500" />
        Baño, peluquería y mimos para tu mascota
      </p>
    </div>
  );
}

function Mosaico({ fotos }: { fotos: FotoMosaico[] }) {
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

const TITULAR = [
  ...'Peluquería y spa con amor para tus'.split(' ').map((texto) => ({ texto, marca: false })),
  ...'perros y gatos'.split(' ').map((texto) => ({ texto, marca: true })),
];

export function PortadaPublica({ nombre, ciudad, descripcion, catalogo, whatsapp }: PortadaPublicaProps) {
  const hayPremios = (catalogo?.campanas.length ?? 0) > 0;
  const confianza = [
    { icono: Heart, texto: 'Atención con amor' },
    { icono: ShieldCheck, texto: 'Productos de calidad' },
    ...(hayPremios ? [{ icono: Gift, texto: 'Programa de premios' }] : []),
  ];

  const fotos = fotosDelCatalogo(catalogo);

  return (
    <>
    <section className="bg-crema">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-x-14 lg:gap-y-6 lg:py-24">
        <div
          className={cn(
            'flex min-w-0 flex-col items-start gap-6 lg:col-start-1 lg:row-start-1',
            fotos.length > 0 && 'lg:row-span-2',
          )}
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-marca-100 bg-superficie px-4 py-1.5 text-sm font-semibold text-marca-700">
            <Sparkles aria-hidden className="size-4" />
            {ciudad ? `Tu spa de mascotas en ${ciudad}` : 'Peluquería y spa para mascotas'}
          </p>
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-texto sm:text-5xl lg:text-6xl">
            {TITULAR.map(({ texto, marca }, indice) => (
              <Fragment key={indice}>
                <span className="palabra-titular">
                  <span className={cn(marca && 'text-marca-700')} style={{ animationDelay: `${150 + indice * 85}ms` }}>
                    {texto}
                  </span>
                </span>{' '}
              </Fragment>
            ))}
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
        {/* En móvil el logo va antes del titular para que se vea cómo se arma. */}
        <div className="order-first min-w-0 lg:col-start-2 lg:row-start-1">
          <TarjetaLogo nombre={nombre} />
        </div>
        {fotos.length > 0 && (
          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            <Mosaico fotos={fotos} />
          </div>
        )}
      </div>
    </section>
    <CintaCinetica />
    {catalogo && <CifrasClave catalogo={catalogo} />}
    </>
  );
}
