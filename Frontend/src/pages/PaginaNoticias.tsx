import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { Paginacion } from '../components/Paginacion';
import { CabeceraVolver, subirAlInicio } from '../features/publico/CabeceraVolver';
import { MetaPublica } from '../features/publico/MetaPublica';
import { TarjetaNoticia } from '../features/publico/TarjetaNoticia';
import { NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useNoticiasPublicas } from '../hooks/useNoticias';
import { useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import { NOTICIAS_POR_PAGINA } from '../utils/noticias';
import { enlaceWhatsapp } from '../utils/whatsapp';

const DESCRIPCION = 'Noticias y consejos de cuidado, baño y bienestar para tu perro o gato.';

export function PaginaNoticias() {
  const [parametros, setParametros] = useSearchParams();
  const pedida = Number(parametros.get('pagina'));
  const pagina = Number.isInteger(pedida) && pedida > 0 ? pedida : 1;
  const consulta = useNoticiasPublicas(pagina, NOTICIAS_POR_PAGINA);
  const catalogo = useCatalogoPublico();
  const negocio = catalogo.data?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const noticias = consulta.data?.datos ?? [];

  useEffect(subirAlInicio, [pagina]);

  return (
    <div className="min-h-dvh bg-acento-50">
      <MetaPublica
        negocio={negocio}
        servicios={catalogo.data?.servicios ?? []}
        pagina={{
          titulo: 'Noticias y consejos',
          descripcion: DESCRIPCION,
          ruta: pagina > 1 ? `/noticias?pagina=${pagina}` : '/noticias',
        }}
      />
      <CabeceraVolver nombre={nombre} whatsapp={negocio?.whatsapp ? enlaceWhatsapp(negocio.whatsapp) : null} />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex max-w-2xl flex-col gap-3">
          <p className="flex items-center gap-3 text-sm font-semibold text-marca-700">
            <span aria-hidden className="costura w-10" />
            Novedades
          </p>
          <h1 className="text-3xl leading-tight font-extrabold text-texto sm:text-4xl">Noticias y consejos</h1>
          <p className="text-base text-texto-suave">{DESCRIPCION}</p>
        </div>

        <EstadoConsulta
          cargando={consulta.isPending}
          error={!consulta.data && consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={Boolean(consulta.data) && noticias.length === 0}
          textoCargando="Cargando noticias"
          mensajeVacio={
            pagina > 1
              ? 'No hay noticias en esta página.'
              : 'Todavía no hemos publicado noticias. Vuelve pronto, estamos preparando consejos para tu mascota.'
          }
          onReintentar={() => void consulta.refetch()}
        >
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {noticias.map((noticia) => (
              <li key={noticia.slug}>
                <TarjetaNoticia noticia={noticia} nivel="h2" />
              </li>
            ))}
          </ul>
        </EstadoConsulta>
        {consulta.data && (consulta.data.total > NOTICIAS_POR_PAGINA || pagina > 1) && (
          <Paginacion
            pagina={pagina}
            porPagina={NOTICIAS_POR_PAGINA}
            total={consulta.data.total}
            actualizando={consulta.isFetching}
            onCambiarPagina={(nueva) => setParametros(nueva > 1 ? { pagina: String(nueva) } : {})}
            sustantivo={{ singular: 'noticia', plural: 'noticias' }}
          />
        )}
      </main>
    </div>
  );
}
