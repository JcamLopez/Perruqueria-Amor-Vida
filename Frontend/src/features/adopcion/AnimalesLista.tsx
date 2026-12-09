import { ArrowLeft, ArrowRight, Eye, EyeOff, Heart, PawPrint, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { urlArchivoPublico } from '../../config/env';
import type { AnimalAdopcion, CambioEstadoAnimal } from '../../types/adopcion.types';
import { resumenAnimal } from '../../utils/adopcion';

interface AnimalesListaProps {
  animales: AnimalAdopcion[];
  ocupado: boolean;
  onMover: (indice: number, direccion: -1 | 1) => void;
  onEditar: (animal: AnimalAdopcion) => void;
  onCambiarEstado: (animal: AnimalAdopcion, cambio: CambioEstadoAnimal) => void;
  onEliminar: (animal: AnimalAdopcion) => void;
}

export function AnimalesLista({ animales, ocupado, onMover, onEditar, onCambiarEstado, onEliminar }: AnimalesListaProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Animales en el orden de la página">
      {animales.map((animal, indice) => {
        const portada = animal.fotos[0];
        const adoptado = animal.estado === 'ADOPTADO';
        return (
          <li key={animal.id}>
            <Card className="flex h-full flex-col overflow-hidden">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-marca-50 text-marca-700">
                {portada ? (
                  <img
                    src={urlArchivoPublico(portada.url)}
                    alt={`Portada de ${animal.nombre}`}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <PawPrint aria-hidden className="size-10" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-bold break-words text-texto">{animal.nombre}</h2>
                  <p className="text-sm text-texto-suave">
                    {resumenAnimal(animal)} · {animal.edadAproximada}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tono={adoptado ? 'acento' : 'exito'}>{adoptado ? 'Adoptado' : 'Disponible'}</Badge>
                  {!animal.visiblePublico && <Badge tono="neutro">Oculto</Badge>}
                  {!animal.activo && <Badge tono="neutro">Inactivo</Badge>}
                </div>
                <div className="mt-auto flex flex-col gap-2 border-t border-borde pt-3">
                  <Button
                    variante={adoptado ? 'secundario' : 'primario'}
                    tamano="sm"
                    icono={
                      adoptado ? <RotateCcw aria-hidden className="size-4" /> : <Heart aria-hidden className="size-4" />
                    }
                    disabled={ocupado}
                    onClick={() => onCambiarEstado(animal, { estado: adoptado ? 'DISPONIBLE' : 'ADOPTADO' })}
                  >
                    {adoptado ? 'Marcar disponible' : 'Marcar adoptado'}
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variante="secundario"
                      tamano="sm"
                      icono={
                        animal.visiblePublico ? (
                          <EyeOff aria-hidden className="size-4" />
                        ) : (
                          <Eye aria-hidden className="size-4" />
                        )
                      }
                      disabled={ocupado}
                      onClick={() => onCambiarEstado(animal, { visiblePublico: !animal.visiblePublico })}
                    >
                      {animal.visiblePublico ? 'Ocultar' : 'Mostrar'}
                    </Button>
                    <Button
                      variante="secundario"
                      tamano="sm"
                      icono={<Pencil aria-hidden className="size-4" />}
                      onClick={() => onEditar(animal)}
                    >
                      Editar
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex">
                      <Button
                        variante="fantasma"
                        tamano="sm"
                        aria-label={`Mover antes a ${animal.nombre}`}
                        disabled={ocupado || indice === 0}
                        onClick={() => onMover(indice, -1)}
                      >
                        <ArrowLeft aria-hidden className="size-4" />
                      </Button>
                      <Button
                        variante="fantasma"
                        tamano="sm"
                        aria-label={`Mover después a ${animal.nombre}`}
                        disabled={ocupado || indice === animales.length - 1}
                        onClick={() => onMover(indice, 1)}
                      >
                        <ArrowRight aria-hidden className="size-4" />
                      </Button>
                    </div>
                    <Button
                      variante="fantasma"
                      tamano="sm"
                      icono={<Trash2 aria-hidden className="size-4" />}
                      onClick={() => onEliminar(animal)}
                      className="text-peligro hover:bg-peligro-50 hover:text-peligro"
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
