import { Fragment, useMemo } from 'react';
import { CalendarPlus, Gift, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CatalogoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { CifrasClave } from './CifrasClave';
import { CintaCinetica } from './CintaCinetica';
import { elementosVitrina } from './elementosVitrina';
import { LogoParticulas } from './LogoParticulas';
import { VitrinaPortada } from './VitrinaPortada';

interface PortadaPublicaProps {
  nombre: string;
  ciudad: string | null;
  descripcion: string | null;
  catalogo: CatalogoPublico | undefined;
  // Hay servicios o paquetes para agendar en línea.
  agendar: boolean;
}

// El logo siempre sobre superficie blanca, con la firma visual y los datos rápidos del negocio.
function TarjetaLogo({ nombre, lugar }: { nombre: string; lugar: string | null }) {
  const datos = [lugar, 'Perros y gatos', 'Agenda en línea'].filter((dato): dato is string => Boolean(dato));
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 rounded-modal border border-borde bg-superficie p-5 shadow-suave sm:gap-8 sm:p-8 lg:max-w-none lg:py-14">
      <LogoParticulas alt={`${nombre}, estética para perros y gatos`} />
      <span aria-hidden className="costura w-32" />
      <p className="text-center text-base font-semibold text-balance text-marca-700">
        <Heart aria-hidden className="mr-2 inline size-4 align-text-bottom fill-acento-500 text-acento-500" />
        Baño, peluquería y mimos para tu mascota
      </p>
      <ul className="flex w-full flex-wrap justify-center gap-x-2 gap-y-1 border-t border-borde pt-4 text-xs text-texto-suave sm:gap-x-3 sm:text-sm">
        {datos.map((dato, indice) => (
          <li key={dato} className="flex items-center gap-2 whitespace-nowrap sm:gap-3">
            {indice > 0 && <span aria-hidden className="size-1 rounded-full bg-acento-500" />}
            {dato}
          </li>
        ))}
      </ul>
    </div>
  );
}

const TITULAR = [
  ...'Peluquería y spa con amor para tus'.split(' ').map((texto) => ({ texto, marca: false })),
  ...'perros y gatos'.split(' ').map((texto) => ({ texto, marca: true })),
];

export function PortadaPublica({ nombre, ciudad, descripcion, catalogo, agendar }: PortadaPublicaProps) {
  const hayPremios = (catalogo?.campanas.length ?? 0) > 0;
  const confianza = [
    { icono: Heart, texto: 'Atención con amor' },
    { icono: ShieldCheck, texto: 'Productos de calidad' },
    ...(hayPremios ? [{ icono: Gift, texto: 'Programa de premios' }] : []),
  ];

  const lugar = catalogo?.negocio.barrio || ciudad;
  // Con trabajos reales (fotos o videos) la vitrina es la protagonista; si no, el logo.
  const elementos = useMemo(() => (catalogo ? elementosVitrina(catalogo) : []), [catalogo]);

  return (
    <>
    <section className="relative bg-crema">
      {/* En celular la barra superior ya tiene WhatsApp: el flotante espera a que pase la portada. */}
      <span aria-hidden data-whatsapp-visible className="pointer-events-none absolute inset-0 sm:hidden" />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-x-10 lg:py-20">
        <div className="flex min-w-0 flex-col items-start gap-6 lg:col-span-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-marca-100 bg-superficie px-4 py-1.5 text-sm font-semibold text-marca-700">
            <Sparkles aria-hidden className="size-4" />
            {ciudad ? `Tu spa de mascotas en ${ciudad}` : 'Peluquería y spa para mascotas'}
          </p>
          <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-texto sm:text-5xl">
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
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {agendar && (
              <Link
                to="/agendar"
                className="destello relative inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full whitespace-nowrap bg-marca-700 px-6 text-base font-semibold text-white shadow-lg shadow-marca-700/20 transition hover:bg-marca-800 motion-safe:hover:-translate-y-0.5"
              >
                <CalendarPlus aria-hidden className="size-5" />
                Agendar cita
              </Link>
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
        {/* En móvil va antes del titular para que lo primero que se vea sean los trabajos. */}
        <div className="order-first min-w-0 lg:order-none lg:col-span-7">
          {elementos.length > 0 ? (
            <VitrinaPortada elementos={elementos} agendar={agendar} />
          ) : (
            <TarjetaLogo nombre={nombre} lugar={lugar} />
          )}
        </div>
      </div>
    </section>
    <CintaCinetica />
    {catalogo && <CifrasClave catalogo={catalogo} />}
    </>
  );
}
