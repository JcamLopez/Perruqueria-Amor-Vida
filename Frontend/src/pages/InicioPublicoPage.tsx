import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { CarruselNoticiasSuperior } from '../features/publico/CarruselNoticiasSuperior';
import { FranjaAdopcion } from '../features/publico/FranjaAdopcion';
import { FranjaNoticias } from '../features/publico/FranjaNoticias';
import { GanadoresPublicos } from '../features/publico/GanadoresPublicos';
import { GaleriaPublica } from '../features/publico/GaleriaPublica';
import { BotonWhatsappFlotante } from '../features/publico/BotonWhatsappFlotante';
import { CatalogoProductos } from '../features/publico/CatalogoProductos';
import { ConsultorPremios } from '../features/publico/ConsultorPremios';
import { ContactoPublico } from '../features/publico/ContactoPublico';
import { EncabezadoPublico, type EnlaceSeccion } from '../features/publico/EncabezadoPublico';
import { MetaPublica } from '../features/publico/MetaPublica';
import { OfertasPublicas } from '../features/publico/OfertasPublicas';
import { PiePublico } from '../features/publico/PiePublico';
import { PortadaPublica } from '../features/publico/PortadaPublica';
import { redesConfiguradas } from '../features/publico/RedesSociales';
import { PaquetesPublicos, ServiciosPublicos } from '../features/publico/ServiciosPublicos';
import { MENSAJE_AGENDAR, NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useAuth } from '../hooks/useAuth';
import { useNoticiasPublicas } from '../hooks/useNoticias';
import { useAdopcionPublica, useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import type { CatalogoPublico } from '../types/publico.types';
import { enlaceWhatsapp } from '../utils/whatsapp';

// Enlaces del menú en el orden del recorrido y solo hacia secciones que se muestran.
function enlacesDisponibles(
  catalogo: CatalogoPublico | undefined,
  enAdopcion: number,
): EnlaceSeccion[] {
  const negocio = catalogo?.negocio;
  const hayContacto = Boolean(
    negocio &&
      (negocio.direccion || negocio.barrio || negocio.ciudad || negocio.horarios || negocio.telefono ||
        negocio.whatsapp || negocio.urlGoogleMaps || redesConfiguradas(negocio).length > 0),
  );
  return [
    { href: '#galeria', texto: 'Galería', visible: (catalogo?.galeria.length ?? 0) > 0 },
    { href: '#paquetes', texto: 'Paquetes', visible: (catalogo?.paquetes.length ?? 0) > 0 },
    { href: '#premios', texto: 'Tus premios', visible: true },
    { href: '#ganadores', texto: 'Ganadores', visible: (catalogo?.ganadores.length ?? 0) > 0, soloMenu: true },
    { href: '#servicios', texto: 'Servicios', visible: (catalogo?.servicios.length ?? 0) > 0 },
    { href: '#productos', texto: 'Productos', visible: (catalogo?.productos.length ?? 0) > 0 },
    { href: '/adopcion', texto: 'Adopción', visible: enAdopcion > 0 },
    { href: '/noticias', texto: 'Noticias', visible: true },
    { href: '#ubicacion', texto: 'Ubicación', visible: hayContacto },
  ]
    .filter((enlace) => enlace.visible)
    .map(({ visible: _visible, ...enlace }) => enlace);
}

export function InicioPublicoPage() {
  const { usuario } = useAuth();
  const { hash } = useLocation();
  const consulta = useCatalogoPublico();
  const catalogo = consulta.data;
  const negocio = catalogo?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const numeroWhatsapp = negocio?.whatsapp ?? null;
  const whatsapp = numeroWhatsapp ? enlaceWhatsapp(numeroWhatsapp, MENSAJE_AGENDAR) : null;
  const enAdopcion = useAdopcionPublica().data?.length ?? 0;
  const noticias = useNoticiasPublicas(1, 5).data?.datos ?? [];
  const enlaces = enlacesDisponibles(catalogo, enAdopcion);
  const hayAgenda = (catalogo?.servicios.length ?? 0) + (catalogo?.paquetes.length ?? 0) > 0;

  // Desplazamiento suave hacia las secciones, solo mientras se ve esta página.
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.add('motion-safe:scroll-smooth');
    return () => raiz.classList.remove('motion-safe:scroll-smooth');
  }, []);

  // Enlaces antiguos a la sección que ahora es una vista propia.
  if (hash === '#agendar') return <Navigate to="/agendar" replace />;

  return (
    <div className="min-h-dvh bg-superficie">
      <MetaPublica negocio={negocio} servicios={catalogo?.servicios ?? []} />
      <EncabezadoPublico
        nombre={nombre}
        enlaces={enlaces}
        whatsapp={whatsapp}
        agendar={hayAgenda}
        sesionIniciada={usuario !== null}
      />

      <main id="inicio" className="scroll-mt-16">
        <CarruselNoticiasSuperior noticias={noticias} />

        <PortadaPublica
          nombre={nombre}
          ciudad={negocio?.ciudad ?? null}
          descripcion={negocio?.descripcionSeo ?? null}
          catalogo={catalogo}
          agendar={hayAgenda}
        />

        {/* Recorrido: lo más visual y emocional arriba; lo que el cliente ya venía buscando, después. */}
        {!catalogo ? (
          <>
            <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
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
            {/* El consultor no depende del catálogo: sigue disponible aunque este falle. */}
            <ConsultorPremios />
          </>
        ) : (
          <>
            <GaleriaPublica publicaciones={catalogo.galeria} />
            <OfertasPublicas promociones={catalogo.promociones} campanas={catalogo.campanas} />
            <PaquetesPublicos paquetes={catalogo.paquetes} />
            <ConsultorPremios />
            <GanadoresPublicos ganadores={catalogo.ganadores} />
            <ServiciosPublicos servicios={catalogo.servicios} />
            <CatalogoProductos catalogo={catalogo} whatsapp={numeroWhatsapp} />
            <FranjaAdopcion cantidad={enAdopcion} />
            <FranjaNoticias noticias={noticias.slice(0, 3)} rosado={enAdopcion === 0} />
            <ContactoPublico negocio={catalogo.negocio} whatsapp={whatsapp} />
          </>
        )}
      </main>

      <PiePublico nombre={nombre} enlaces={enlaces} sesionIniciada={usuario !== null} redes={negocio} />
      {whatsapp && <BotonWhatsappFlotante enlace={whatsapp} />}
    </div>
  );
}
