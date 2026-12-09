import { useEffect } from 'react';
import type { Negocio } from '../../types/negocio.types';
import type { ItemPublico } from '../../types/publico.types';

const NOMBRE_POR_DEFECTO = 'Perruquería Amor y Vida';
const DESCRIPCION_POR_DEFECTO =
  'Perruquería y estética canina y felina: baño, peluquería, corte de uñas, limpieza de oídos y productos para tu mascota.';

interface MetaPublicaProps {
  negocio: Negocio | undefined;
  servicios: ItemPublico[];
  // Para vistas distintas de la portada: título propio (antecede al nombre), descripción y ruta canónica.
  pagina?: { titulo: string; descripcion: string; ruta: string; imagen?: string; tipo?: 'article' };
}

// Metadatos y datos estructurados de la vista pública. React 19 eleva <title>, <meta> y <link> al <head>.
export function MetaPublica({ negocio, servicios, pagina }: MetaPublicaProps) {
  // Las etiquetas base de index.html (para lectores sin JavaScript) se reemplazan por las dinámicas.
  useEffect(() => {
    document.head.querySelectorAll('[data-base]').forEach((etiqueta) => etiqueta.remove());
  }, []);

  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const ciudad = negocio?.ciudad;
  const titulo = pagina
    ? `${pagina.titulo} · ${nombre}`
    : `${nombre} · Peluquería canina y felina${ciudad ? ` en ${ciudad}` : ''}`;
  const descripcion = pagina?.descripcion ?? negocio?.descripcionSeo ?? DESCRIPCION_POR_DEFECTO;
  const sitio = `${window.location.origin}/`;
  const url = `${window.location.origin}${pagina?.ruta ?? '/'}`;
  const logo = `${window.location.origin}/Logo.jpeg`;
  const imagen = pagina?.imagen ?? logo;
  const redes = [negocio?.instagramUrl, negocio?.facebookUrl, negocio?.tiktokUrl].filter(
    (url): url is string => Boolean(url),
  );

  const datosEstructurados = {
    '@context': 'https://schema.org',
    '@type': 'PetStore',
    name: nombre,
    description: negocio?.descripcionSeo ?? DESCRIPCION_POR_DEFECTO,
    url: sitio,
    image: logo,
    ...(negocio?.telefono || negocio?.whatsapp ? { telephone: negocio.telefono ?? `+${negocio.whatsapp}` } : {}),
    ...(negocio?.direccion || ciudad
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: [negocio?.direccion, negocio?.barrio].filter(Boolean).join(', ') || undefined,
            addressLocality: ciudad ?? undefined,
            addressCountry: 'CO',
          },
        }
      : {}),
    ...(negocio?.urlGoogleMaps ? { hasMap: negocio.urlGoogleMaps } : {}),
    // Perfiles oficiales: ayudan a Google a relacionar el negocio con sus redes.
    ...(redes.length > 0 ? { sameAs: redes } : {}),
    ...(servicios.length > 0
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Servicios',
            itemListElement: servicios.map((servicio) => ({
              '@type': 'Offer',
              price: servicio.precio,
              priceCurrency: 'COP',
              itemOffered: { '@type': 'Service', name: servicio.nombre },
            })),
          },
        }
      : {}),
  };

  return (
    <>
      <title>{titulo}</title>
      <meta name="description" content={descripcion} />
      <link rel="canonical" href={url} />
      <meta property="og:type" content={pagina?.tipo ?? 'website'} />
      <meta property="og:locale" content="es_CO" />
      <meta property="og:title" content={titulo} />
      <meta property="og:description" content={descripcion} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={imagen} />
      <script
        type="application/ld+json"
        // Se escapa "<" para que ningún texto del panel pueda cerrar la etiqueta.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
