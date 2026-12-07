import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import type { PublicacionPublica } from '../../types/galeria.types';
import { DeslizadorAntesDespues } from './DeslizadorAntesDespues';
import { Seccion } from './Seccion';
import { TarjetaVideo } from './TarjetaVideo';

function TarjetaTransformacion({ publicacion }: { publicacion: PublicacionPublica }) {
  if (!publicacion.imagenAntesUrl || !publicacion.imagenDespuesUrl) return null;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-tarjeta border border-borde bg-superficie shadow-suave transition duration-300 motion-safe:hover:-translate-y-1 hover:border-marca-100 hover:shadow-lg hover:shadow-marca-700/10">
      <DeslizadorAntesDespues
        titulo={publicacion.titulo}
        antesUrl={publicacion.imagenAntesUrl}
        despuesUrl={publicacion.imagenDespuesUrl}
      />
      <div className="flex flex-col gap-1.5 p-5">
        <h3 className="text-lg leading-snug font-bold text-texto">{publicacion.titulo}</h3>
        {publicacion.descripcion && <p className="text-sm text-texto-suave">{publicacion.descripcion}</p>}
      </div>
    </article>
  );
}

// Sección pública "Transformaciones y videos" (contenido publicado desde el panel, en su orden).
export function GaleriaPublica({ publicaciones }: { publicaciones: PublicacionPublica[] }) {
  const revelarTransformaciones = useAnimacionEntrada<HTMLDivElement>();
  const revelarVideos = useAnimacionEntrada<HTMLDivElement>();
  if (publicaciones.length === 0) return null;
  const transformaciones = publicaciones.filter((publicacion) => publicacion.tipo === 'ANTES_DESPUES');
  const videos = publicaciones.filter((publicacion) => publicacion.tipo === 'VIDEO');

  return (
    <Seccion
      id="galeria"
      antetitulo="Antes y después"
      titulo="Transformaciones y videos"
      descripcion={
        transformaciones.length > 0
          ? 'Desliza para ver el cambio. Así salen nuestros consentidos después de su visita.'
          : 'Mira cómo consentimos a cada mascota en su visita.'
      }
      fondo="rosado"
    >
      <div className="flex flex-col gap-10">
        {transformaciones.length > 0 && (
          <div ref={revelarTransformaciones} data-revelar-grupo className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {transformaciones.map((publicacion) => (
              <TarjetaTransformacion key={publicacion.id} publicacion={publicacion} />
            ))}
          </div>
        )}
        {/* Videos con el mismo alto: área multimedia 4:3 y cuerpo flexible. */}
        {videos.length > 0 && (
          <div ref={revelarVideos} data-revelar-grupo className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((publicacion) => (
              <TarjetaVideo key={publicacion.id} publicacion={publicacion} />
            ))}
          </div>
        )}
      </div>
    </Seccion>
  );
}
