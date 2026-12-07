import { Gift, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { clasesBoton } from '../components/ui/Button';
import { CatalogoProductos } from '../features/publico/CatalogoProductos';
import { ConsultorPremios } from '../features/publico/ConsultorPremios';
import { ContactoPublico } from '../features/publico/ContactoPublico';
import { MetaPublica } from '../features/publico/MetaPublica';
import { OfertasPublicas } from '../features/publico/OfertasPublicas';
import { Seccion } from '../features/publico/Seccion';
import { TarjetaItem } from '../features/publico/TarjetaItem';
import { useAuth } from '../hooks/useAuth';
import { useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import { enlaceWhatsapp, MENSAJE_WHATSAPP } from '../utils/whatsapp';

export function InicioPublicoPage() {
  const { usuario } = useAuth();
  const consulta = useCatalogoPublico();
  const catalogo = consulta.data;
  const negocio = catalogo?.negocio;
  const nombre = negocio?.nombreComercial ?? 'Perruquería Amor y Vida';
  const whatsapp = negocio?.whatsapp ? enlaceWhatsapp(negocio.whatsapp, MENSAJE_WHATSAPP) : null;

  return (
    <div className="min-h-dvh bg-fondo">
      <MetaPublica negocio={negocio} servicios={catalogo?.servicios ?? []} />

      <header className="sticky top-0 z-30 border-b border-borde bg-superficie">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="#inicio" className="shrink-0">
            <img src="/Logo.jpeg" alt={`Logo de ${nombre}`} width={739} height={249} className="h-11 w-auto" />
          </a>
          <nav aria-label="Secciones de la página" className="hidden gap-5 text-sm font-semibold text-texto md:flex">
            <a href="#premios" className="hover:text-marca-700">
              Premios
            </a>
            <a href="#servicios" className="hover:text-marca-700">
              Servicios
            </a>
            <a href="#productos" className="hover:text-marca-700">
              Productos
            </a>
            <a href="#contacto" className="hover:text-marca-700">
              Contacto
            </a>
          </nav>
          <Link
            to={usuario ? '/panel' : '/login'}
            rel="nofollow"
            className="shrink-0 text-sm font-medium text-texto-suave hover:text-marca-700 hover:underline"
          >
            {usuario ? 'Ir al panel' : 'Iniciar sesión'}
          </Link>
        </div>
      </header>

      <main id="inicio">
        <section className="bg-superficie">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6 sm:py-14">
            <img
              src="/Logo.jpeg"
              alt={`${nombre}, estética para perros y gatos`}
              width={739}
              height={249}
              className="h-auto w-full max-w-xs sm:max-w-sm"
            />
            <div aria-hidden className="costura w-24" />
            <h1 className="max-w-3xl text-3xl font-bold text-texto sm:text-4xl">
              Peluquería y baño para perros y gatos{negocio?.ciudad ? ` en ${negocio.ciudad}` : ''}
            </h1>
            <p className="max-w-2xl text-base text-texto-suave">
              {negocio?.descripcionSeo ?? 'Cuidamos a tu mascota con amor: baño, peluquería, estética y productos.'}
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <a href="#premios" className={clasesBoton('primario')}>
                <Gift aria-hidden className="size-4" />
                Consultar mis premios
              </a>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
                  <MessageCircle aria-hidden className="size-4" />
                  Escribir por WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>

        <ConsultorPremios />

        {!catalogo ? (
          <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
            <EstadoConsulta
              cargando={consulta.isPending}
              error={consulta.isError ? extraerMensajeError(consulta.error) : null}
              vacio={false}
              textoCargando="Cargando nuestro catálogo"
              mensajeVacio={null}
              onReintentar={() => void consulta.refetch()}
            >
              {null}
            </EstadoConsulta>
          </div>
        ) : (
          <>
            {(catalogo.servicios.length > 0 || catalogo.paquetes.length > 0) && (
              <Seccion id="servicios" titulo="Servicios y paquetes" descripcion="Precios actualizados.">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {catalogo.servicios.map((servicio) => (
                    <TarjetaItem key={servicio.id} item={servicio} alt={`Servicio de ${servicio.nombre} para mascotas`} />
                  ))}
                </div>
                {catalogo.paquetes.length > 0 && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {catalogo.paquetes.map((paquete) => (
                      <TarjetaItem key={paquete.id} item={paquete} alt={`Paquete ${paquete.nombre} para mascotas`}>
                        <p className="text-sm text-texto">
                          <span className="font-semibold">Paquete que incluye:</span> {paquete.servicios.join(', ')}
                        </p>
                      </TarjetaItem>
                    ))}
                  </div>
                )}
              </Seccion>
            )}
            <OfertasPublicas promociones={catalogo.promociones} campanas={catalogo.campanas} />
            <CatalogoProductos catalogo={catalogo} />
            <ContactoPublico negocio={catalogo.negocio} />
          </>
        )}
      </main>

      <footer className="border-t border-borde py-8 pb-24 text-center text-sm text-texto-suave">
        <p>
          © {new Date().getFullYear()} {nombre}
        </p>
      </footer>

      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          aria-label="Escribir por WhatsApp"
          className="fixed right-4 bottom-4 z-30 flex size-14 items-center justify-center rounded-full bg-marca-700 text-white shadow-lg hover:bg-marca-800"
        >
          <MessageCircle aria-hidden className="size-6" />
        </a>
      )}
    </div>
  );
}
