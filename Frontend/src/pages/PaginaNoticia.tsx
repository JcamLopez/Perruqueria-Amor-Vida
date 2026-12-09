import { CalendarPlus, MessageCircle, Share2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { urlArchivoPublico } from '../config/env';
import { CabeceraVolver, subirAlInicio } from '../features/publico/CabeceraVolver';
import { FotosArticulo } from '../features/publico/FotosArticulo';
import { MetaPublica } from '../features/publico/MetaPublica';
import { TarjetaVideo } from '../features/publico/TarjetaVideo';
import { NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useNoticiaPublica } from '../hooks/useNoticias';
import { useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import type { RecomendacionPublica } from '../types/noticias.types';
import { formatearFechaCalendario } from '../utils/fechas';
import { formatearCOP } from '../utils/moneda';
import { enlaceCompartir, ETIQUETA_RECOMENDACION, mensajeProductoRecomendado, parrafos } from '../utils/noticias';
import { enlaceWhatsapp } from '../utils/whatsapp';

const BOTON =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold whitespace-nowrap transition-colors';
const BOTON_PRINCIPAL = `${BOTON} bg-marca-700 text-white hover:bg-marca-800`;

function Recomendacion({ item, whatsapp }: { item: RecomendacionPublica; whatsapp: string | null }) {
  const rebajado = item.promocion?.precioPromocional ?? null;
  return (
    <aside
      aria-label="Te recomendamos"
      className="flex flex-col gap-4 rounded-tarjeta border border-acento-200 bg-acento-50 p-5 sm:flex-row sm:items-center"
    >
      {item.imagenUrl && (
        <img
          src={urlArchivoPublico(item.imagenUrl)}
          alt={item.nombre}
          loading="lazy"
          className="aspect-[4/3] w-full rounded-control object-cover sm:w-40"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm font-semibold text-marca-700">
          Te recomendamos · {ETIQUETA_RECOMENDACION[item.tipo]}
        </p>
        <p className="text-xl font-bold break-words text-texto">{item.nombre}</p>
        <p className="flex flex-wrap items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-extrabold text-marca-700">{formatearCOP(rebajado ?? item.precio)}</span>
          {rebajado !== null && <s className="text-sm text-texto-suave">{formatearCOP(item.precio)}</s>}
        </p>
        {item.promocion && <p className="text-sm text-texto-suave">{item.promocion.nombre}</p>}
      </div>
      {item.tipo === 'PRODUCTO' ? (
        whatsapp && (
          <a
            href={enlaceWhatsapp(whatsapp, mensajeProductoRecomendado(item.nombre))}
            target="_blank"
            rel="noreferrer"
            className={BOTON_PRINCIPAL}
          >
            <MessageCircle aria-hidden className="size-5" />
            Preguntar
          </a>
        )
      ) : (
        <Link
          to={`/agendar?${item.tipo === 'SERVICIO' ? 'servicio' : 'paquete'}=${item.id}`}
          className={BOTON_PRINCIPAL}
        >
          <CalendarPlus aria-hidden className="size-5" />
          Agendar
        </Link>
      )}
    </aside>
  );
}

export function PaginaNoticia() {
  const { slug = '' } = useParams();
  const consulta = useNoticiaPublica(slug);
  const catalogo = useCatalogoPublico();
  const negocio = catalogo.data?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const whatsapp = negocio?.whatsapp ?? null;
  const noticia = consulta.data;
  const url = `${window.location.origin}/noticias/${slug}`;

  useEffect(subirAlInicio, [slug]);

  return (
    <div className="min-h-dvh bg-fondo">
      {noticia ? (
        <MetaPublica
          negocio={negocio}
          servicios={catalogo.data?.servicios ?? []}
          pagina={{
            titulo: noticia.titulo,
            descripcion: noticia.resumen,
            ruta: `/noticias/${noticia.slug}`,
            tipo: 'article',
            imagen: noticia.imagenUrl
              ? new URL(urlArchivoPublico(noticia.imagenUrl), window.location.origin).href
              : undefined,
          }}
        />
      ) : (
        <>
          <title>{`Noticia · ${nombre}`}</title>
          {consulta.isError && <meta name="robots" content="noindex" />}
        </>
      )}
      <CabeceraVolver nombre={nombre} whatsapp={whatsapp ? enlaceWhatsapp(whatsapp) : null} />

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/noticias"
          onClick={subirAlInicio}
          className="mb-5 inline-block text-sm font-semibold text-marca-700 hover:underline"
        >
          Todas las noticias
        </Link>
        <EstadoConsulta
          cargando={consulta.isPending}
          error={consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={false}
          textoCargando="Cargando la noticia"
          mensajeVacio={null}
          onReintentar={() => void consulta.refetch()}
        >
          {noticia && (
            <article className="flex flex-col gap-6 rounded-modal border border-borde bg-superficie p-5 shadow-suave sm:p-10">
              <header className="flex flex-col gap-3">
                <time dateTime={noticia.fechaPublicacion} className="text-sm text-texto-suave">
                  {formatearFechaCalendario(noticia.fechaPublicacion)}
                </time>
                <h1 className="text-3xl leading-tight font-extrabold break-words text-texto sm:text-4xl">
                  {noticia.titulo}
                </h1>
                <span aria-hidden className="costura w-20" />
              </header>
              {noticia.imagenUrl && (
                <img
                  src={urlArchivoPublico(noticia.imagenUrl)}
                  alt={`Portada: ${noticia.titulo}`}
                  className="max-h-[28rem] w-full rounded-tarjeta object-cover"
                />
              )}
              <div className="flex flex-col gap-4 text-base leading-relaxed break-words text-texto sm:text-lg">
                {parrafos(noticia.contenido).map((parrafo, indice) => (
                  <p key={indice} className="whitespace-pre-line">
                    {parrafo}
                  </p>
                ))}
              </div>
              {noticia.video && (
                <div className="mx-auto w-full max-w-xl">
                  <TarjetaVideo
                    nivel="h2"
                    publicacion={{ ...noticia.video, titulo: 'Mira el video', descripcion: null, miniaturaUrl: null }}
                  />
                </div>
              )}
              <FotosArticulo titulo={noticia.titulo} imagenes={noticia.imagenes} />
              {noticia.recomendacion && <Recomendacion item={noticia.recomendacion} whatsapp={whatsapp} />}
              <a
                href={enlaceCompartir(noticia.titulo, url)}
                target="_blank"
                rel="noreferrer"
                className={`${BOTON} self-stretch border border-marca-100 text-marca-700 hover:border-marca-700 hover:bg-marca-50 sm:self-start`}
              >
                <Share2 aria-hidden className="size-5" />
                Compartir por WhatsApp
              </a>
            </article>
          )}
        </EstadoConsulta>
      </main>
    </div>
  );
}
