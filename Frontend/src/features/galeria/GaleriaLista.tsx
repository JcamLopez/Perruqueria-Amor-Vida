import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Power, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { PublicacionGaleria } from '../../types/galeria.types';
import { NOMBRE_PLATAFORMA } from '../../utils/enlaces';
import { MiniaturaPublicacion } from './MiniaturaPublicacion';

interface GaleriaListaProps {
  publicaciones: PublicacionGaleria[];
  ocupado: boolean;
  onMover: (indice: number, direccion: -1 | 1) => void;
  onEditar: (publicacion: PublicacionGaleria) => void;
  onCambiarEstado: (publicacion: PublicacionGaleria, estado: { activo?: boolean; visiblePublico?: boolean }) => void;
  onEliminar: (publicacion: PublicacionGaleria) => void;
}

function textoTipo(publicacion: PublicacionGaleria): string {
  if (publicacion.tipo === 'ANTES_DESPUES') return 'Antes y después';
  if (!publicacion.plataforma) return 'Video';
  const nombre = NOMBRE_PLATAFORMA[publicacion.plataforma];
  return publicacion.plataforma === 'YOUTUBE' && publicacion.vertical ? `${nombre} Shorts` : `Video de ${nombre}`;
}

// Se publica solo si está activa, visible y completa.
function EstadoPublicacion({ publicacion }: { publicacion: PublicacionGaleria }) {
  if (!publicacion.activo) return <Badge tono="neutro">Inactiva</Badge>;
  if (!publicacion.completa) return <Badge tono="acento">Faltan fotos</Badge>;
  if (!publicacion.visiblePublico) return <Badge tono="neutro">Oculta</Badge>;
  return <Badge tono="exito">Publicada</Badge>;
}

export function GaleriaLista({ publicaciones, ocupado, onMover, onEditar, onCambiarEstado, onEliminar }: GaleriaListaProps) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Publicaciones en el orden de la página">
      {publicaciones.map((publicacion, indice) => (
        <li key={publicacion.id}>
          <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span className="w-6 shrink-0 text-center text-sm font-semibold text-texto-suave tabular-nums">
                {indice + 1}
              </span>
              <MiniaturaPublicacion publicacion={publicacion} className="h-16 w-20 sm:h-20 sm:w-28" />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="line-clamp-2 font-semibold break-words text-texto">{publicacion.titulo}</p>
                <p className="text-sm text-texto-suave">{textoTipo(publicacion)}</p>
                <div className="flex flex-wrap gap-1.5">
                  <EstadoPublicacion publicacion={publicacion} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Subir “${publicacion.titulo}” en el orden`}
                disabled={ocupado || indice === 0}
                onClick={() => onMover(indice, -1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Bajar “${publicacion.titulo}” en el orden`}
                disabled={ocupado || indice === publicaciones.length - 1}
                onClick={() => onMover(indice, 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </Button>
              <Button
                variante="secundario"
                tamano="sm"
                icono={<Pencil aria-hidden className="size-4" />}
                onClick={() => onEditar(publicacion)}
              >
                Editar
              </Button>
              <Button
                variante="secundario"
                tamano="sm"
                icono={
                  publicacion.visiblePublico ? (
                    <EyeOff aria-hidden className="size-4" />
                  ) : (
                    <Eye aria-hidden className="size-4" />
                  )
                }
                disabled={ocupado}
                onClick={() => onCambiarEstado(publicacion, { visiblePublico: !publicacion.visiblePublico })}
              >
                {publicacion.visiblePublico ? 'Ocultar' : 'Mostrar'}
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                icono={<Power aria-hidden className="size-4" />}
                disabled={ocupado}
                onClick={() => onCambiarEstado(publicacion, { activo: !publicacion.activo })}
              >
                {publicacion.activo ? 'Desactivar' : 'Activar'}
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Eliminar “${publicacion.titulo}”`}
                onClick={() => onEliminar(publicacion)}
              >
                <Trash2 aria-hidden className="size-4 text-peligro" />
              </Button>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}
