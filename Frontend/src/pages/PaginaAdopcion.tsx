import { useEffect } from 'react';
import { EstadoConsulta } from '../components/EstadoConsulta';
import { AdopcionPublica } from '../features/publico/AdopcionPublica';
import { CabeceraVolver, subirAlInicio } from '../features/publico/CabeceraVolver';
import { MetaPublica } from '../features/publico/MetaPublica';
import { NOMBRE_POR_DEFECTO } from '../features/publico/textosPublicos';
import { useAdopcionPublica, useCatalogoPublico } from '../hooks/usePublico';
import { extraerMensajeError } from '../services/api';
import { enlaceWhatsapp } from '../utils/whatsapp';

const DESCRIPCION =
  'Perros y gatos que buscan hogar. Conoce sus fotos y datos, y pregunta por ellos por WhatsApp o visítanos.';
const MENSAJE_SIN_ANIMALES = 'Hola, quiero saber cuándo tendrán animales en adopción.';

export function PaginaAdopcion() {
  const consulta = useAdopcionPublica();
  // Contacto actualizado del negocio, también al entrar directo por el enlace.
  const catalogo = useCatalogoPublico();
  const negocio = catalogo.data?.negocio;
  const nombre = negocio?.nombreComercial ?? NOMBRE_POR_DEFECTO;
  const numero = negocio?.whatsapp ?? null;
  const urlMapa = negocio?.urlGoogleMaps ?? null;
  const direccion = [negocio?.direccion, negocio?.barrio, negocio?.ciudad].filter(Boolean).join(', ') || null;
  const animales = consulta.data ?? [];

  useEffect(subirAlInicio, []);

  return (
    <div className="min-h-dvh bg-acento-50">
      <MetaPublica
        negocio={negocio}
        servicios={catalogo.data?.servicios ?? []}
        pagina={{ titulo: 'Animales en adopción', descripcion: DESCRIPCION, ruta: '/adopcion' }}
      />
      <CabeceraVolver nombre={nombre} whatsapp={numero ? enlaceWhatsapp(numero) : null} />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex max-w-2xl flex-col gap-3">
          <p className="flex items-center gap-3 text-sm font-semibold text-marca-700">
            <span aria-hidden className="costura w-10" />
            Adopción
          </p>
          <h1 className="text-3xl leading-tight font-extrabold text-texto sm:text-4xl">Buscan un hogar</h1>
          <p className="text-base text-texto-suave">
            Conócelos y, si alguno te roba el corazón, escríbenos o pasa a visitarnos.
          </p>
        </div>

        <EstadoConsulta
          // Se espera también el contacto para no pintar botones ni mensajes incompletos.
          cargando={consulta.isPending || catalogo.isPending}
          error={!consulta.data && consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={Boolean(consulta.data) && animales.length === 0}
          textoCargando="Cargando"
          mensajeVacio={
            <>
              Por ahora no hay animales en adopción.{' '}
              {numero ? (
                <a
                  href={enlaceWhatsapp(numero, MENSAJE_SIN_ANIMALES)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-marca-700 underline"
                >
                  Pregúntanos por WhatsApp.
                </a>
              ) : (
                'Vuelve pronto.'
              )}
              {urlMapa && (
                <>
                  {' '}
                  También puedes{' '}
                  <a href={urlMapa} target="_blank" rel="noreferrer" className="font-semibold text-marca-700 underline">
                    visitarnos
                  </a>
                  .
                </>
              )}
            </>
          }
          onReintentar={() => void consulta.refetch()}
        >
          <AdopcionPublica animales={animales} whatsapp={numero} urlMapa={urlMapa} direccion={direccion} />
        </EstadoConsulta>
      </main>
    </div>
  );
}
