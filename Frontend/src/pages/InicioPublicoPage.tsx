import { useEffect } from 'react';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { BotonWhatsappFlotante } from '../features/publico/BotonWhatsappFlotante';
import { CatalogoProductos } from '../features/publico/CatalogoProductos';
import { ConsultorPremios } from '../features/publico/ConsultorPremios';
import { ContactoPublico } from '../features/publico/ContactoPublico';
import { EncabezadoPublico, type EnlaceSeccion } from '../features/publico/EncabezadoPublico';
import { MetaPublica } from '../features/publico/MetaPublica';
import { OfertasPublicas } from '../features/publico/OfertasPublicas';
import { PiePublico } from '../features/publico/PiePublico';
import { PortadaPublica } from '../features/publico/PortadaPublica';
import { PaquetesPublicos, ServiciosPublicos } from '../features/publico/ServiciosPublicos';
import { MENSAJE_AGENDAR, NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useAuth } from '../hooks/useAuth';
import { useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import type { CatalogoPublico } from '../types/publico.types';
import { enlaceWhatsapp } from '../utils/whatsapp';

// Enlaces del menú solo hacia secciones que se muestran.
function enlacesDisponibles(catalogo: CatalogoPublico | undefined): EnlaceSeccion[] {
  const negocio = catalogo?.negocio;
  const hayContacto = Boolean(
    negocio &&
      (negocio.direccion || negocio.barrio || negocio.ciudad || negocio.horarios || negocio.telefono ||
        negocio.whatsapp || negocio.urlGoogleMaps),
  );
  return [
    { href: '#servicios', texto: 'Servicios', visible: (catalogo?.servicios.length ?? 0) > 0 },
    { href: '#paquetes', texto: 'Paquetes', visible: (catalogo?.paquetes.length ?? 0) > 0 },
    { href: '#productos', texto: 'Productos', visible: (catalogo?.productos.length ?? 0) > 0 },
    { href: '#premios', texto: 'Tus premios', visible: true },
    { href: '#ubicacion', texto: 'Ubicación', visible: hayContacto },
  ]
    .filter((enlace) => enlace.visible)
    .map(({ href, texto }) => ({ href, texto }));
}

export function InicioPublicoPage() {
  const { usuario } = useAuth();
  const consulta = useCatalogoPublico();
  const catalogo = consulta.data;
  const negocio = catalogo?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const numeroWhatsapp = negocio?.whatsapp ?? null;
  const whatsapp = numeroWhatsapp ? enlaceWhatsapp(numeroWhatsapp, MENSAJE_AGENDAR) : null;
  const enlaces = enlacesDisponibles(catalogo);

  // Desplazamiento suave hacia las secciones, solo mientras se ve esta página.
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.add('motion-safe:scroll-smooth');
    return () => raiz.classList.remove('motion-safe:scroll-smooth');
  }, []);

  return (
    <div className="min-h-dvh bg-superficie">
      <MetaPublica negocio={negocio} servicios={catalogo?.servicios ?? []} />
      <EncabezadoPublico nombre={nombre} enlaces={enlaces} whatsapp={whatsapp} sesionIniciada={usuario !== null} />

      <main id="inicio" className="scroll-mt-16">
        <PortadaPublica
          nombre={nombre}
          ciudad={negocio?.ciudad ?? null}
          descripcion={negocio?.descripcionSeo ?? null}
          catalogo={catalogo}
          whatsapp={whatsapp}
        />

        <ConsultorPremios />

        {!catalogo ? (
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
        ) : (
          <>
            <OfertasPublicas promociones={catalogo.promociones} campanas={catalogo.campanas} />
            <ServiciosPublicos servicios={catalogo.servicios} />
            <PaquetesPublicos paquetes={catalogo.paquetes} />
            <CatalogoProductos catalogo={catalogo} whatsapp={numeroWhatsapp} />
            <ContactoPublico negocio={catalogo.negocio} whatsapp={whatsapp} />
          </>
        )}
      </main>

      <PiePublico nombre={nombre} enlaces={enlaces} sesionIniciada={usuario !== null} />
      {whatsapp && <BotonWhatsappFlotante enlace={whatsapp} />}
    </div>
  );
}
