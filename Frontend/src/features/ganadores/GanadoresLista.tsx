import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Power, Trash2, Trophy } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { urlArchivoPublico } from '../../config/env';
import type { Ganador } from '../../types/ganadores.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { INSIGNIA_GANADOR } from '../../utils/ganadores';

interface GanadoresListaProps {
  ganadores: Ganador[];
  ocupado: boolean;
  onMover: (indice: number, direccion: -1 | 1) => void;
  onEditar: (ganador: Ganador) => void;
  onCambiarEstado: (ganador: Ganador, estado: { activo?: boolean; visiblePublico?: boolean }) => void;
  onEliminar: (ganador: Ganador) => void;
}

function EstadoGanador({ ganador }: { ganador: Ganador }) {
  if (!ganador.activo) return <Badge tono="neutro">Inactiva</Badge>;
  if (!ganador.visiblePublico) return <Badge tono="neutro">Oculta</Badge>;
  if (ganador.expirado) return null;
  return <Badge tono="exito">Publicada</Badge>;
}

export function GanadoresLista({ ganadores, ocupado, onMover, onEditar, onCambiarEstado, onEliminar }: GanadoresListaProps) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Ganadores en el orden de la página">
      {ganadores.map((ganador, indice) => (
        <li key={ganador.id}>
          <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span className="w-6 shrink-0 text-center text-sm font-semibold text-texto-suave tabular-nums">
                {indice + 1}
              </span>
              <span className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-control bg-marca-50 text-marca-700 sm:h-20 sm:w-28">
                {ganador.imagenUrl ? (
                  <img src={urlArchivoPublico(ganador.imagenUrl)} alt="" className="size-full object-cover" />
                ) : (
                  <Trophy aria-hidden className="size-6" />
                )}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-semibold break-words text-texto">
                  {ganador.nombreGanador}
                  {ganador.nombreMascota && ` y ${ganador.nombreMascota}`}
                </p>
                <p className="line-clamp-2 text-sm break-words text-texto-suave">
                  {ganador.premio} · {formatearFechaCalendario(ganador.fechaEntrega)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tono="acento">{INSIGNIA_GANADOR[ganador.categoriaPeriodo]}</Badge>
                  <EstadoGanador ganador={ganador} />
                  {ganador.expirado && <Badge tono="neutro">Expirada — ya no visible</Badge>}
                </div>
                {ganador.visibleHasta && (
                  <p className="text-xs text-texto-suave">
                    {ganador.expirado ? 'Estuvo visible hasta el ' : 'Visible hasta el '}
                    {formatearFechaCalendario(ganador.visibleHasta)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Subir a ${ganador.nombreGanador} en el orden`}
                disabled={ocupado || indice === 0}
                onClick={() => onMover(indice, -1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Bajar a ${ganador.nombreGanador} en el orden`}
                disabled={ocupado || indice === ganadores.length - 1}
                onClick={() => onMover(indice, 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </Button>
              <Button
                variante="secundario"
                tamano="sm"
                icono={<Pencil aria-hidden className="size-4" />}
                onClick={() => onEditar(ganador)}
              >
                Editar
              </Button>
              <Button
                variante="secundario"
                tamano="sm"
                icono={
                  ganador.visiblePublico ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />
                }
                disabled={ocupado}
                onClick={() => onCambiarEstado(ganador, { visiblePublico: !ganador.visiblePublico })}
              >
                {ganador.visiblePublico ? 'Ocultar' : 'Mostrar'}
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                icono={<Power aria-hidden className="size-4" />}
                disabled={ocupado}
                onClick={() => onCambiarEstado(ganador, { activo: !ganador.activo })}
              >
                {ganador.activo ? 'Desactivar' : 'Activar'}
              </Button>
              <Button
                variante="fantasma"
                tamano="sm"
                aria-label={`Eliminar a ${ganador.nombreGanador}`}
                onClick={() => onEliminar(ganador)}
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
