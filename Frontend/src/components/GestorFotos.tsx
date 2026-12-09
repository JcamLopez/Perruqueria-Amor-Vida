import { ArrowLeft, ArrowRight, ImagePlus, RotateCw, Star, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { urlArchivoPublico } from '../config/env';
import { cn } from '../utils/cn';
import { ACEPTAR_FOTO } from '../utils/fotos';
import { Button } from './ui/Button';

// Foto elegida en el navegador que todavía no está en el servidor.
export interface FotoPendiente {
  clave: string;
  archivo: File;
  vista: string;
  // Motivo por el que no subió.
  error: string | null;
}

interface GestorFotosProps {
  titulo: string;
  ayuda: string;
  maximo: number;
  // La primera foto se marca como portada y se puede elegir con la estrella.
  conPortada?: boolean;
  guardadas: ReadonlyArray<{ id: number; url: string }>;
  pendientes: FotoPendiente[];
  ocupado: boolean;
  // true cuando el registro ya existe: las fallidas se pueden reintentar.
  puedeReintentar: boolean;
  onElegir: (archivos: File[]) => void;
  onOrdenar: (ids: number[]) => void;
  onQuitar: (fotoId: number) => void;
  onCambiarPendientes: (pendientes: FotoPendiente[]) => void;
  onReintentar: () => void;
}

function mover<T>(lista: readonly T[], desde: number, hasta: number): T[] {
  const copia = [...lista];
  copia.splice(hasta, 0, ...copia.splice(desde, 1));
  return copia;
}

export function GestorFotos(props: GestorFotosProps) {
  const { titulo, ayuda, maximo, conPortada = false, guardadas, pendientes, ocupado, puedeReintentar } = props;
  const entrada = useRef<HTMLInputElement>(null);
  const total = guardadas.length + pendientes.length;
  const hayFallidas = pendientes.some((foto) => foto.error);

  // Guardadas y pendientes se ordenan cada una entre las suyas.
  const tarjetas = [
    ...guardadas.map((foto, indice) => ({
      clave: `foto-${foto.id}`,
      vista: urlArchivoPublico(foto.url),
      error: null as string | null,
      indice,
      cantidad: guardadas.length,
      mover: (hasta: number) => props.onOrdenar(mover(guardadas, indice, hasta).map((item) => item.id)),
      quitar: () => props.onQuitar(foto.id),
    })),
    ...pendientes.map((foto, indice) => ({
      clave: foto.clave,
      vista: foto.vista,
      error: foto.error,
      indice,
      cantidad: pendientes.length,
      mover: (hasta: number) => props.onCambiarPendientes(mover(pendientes, indice, hasta)),
      quitar: () => props.onCambiarPendientes(pendientes.filter((item) => item.clave !== foto.clave)),
    })),
  ];

  return (
    <section aria-label={titulo} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-texto">
          {titulo} ({total} de {maximo})
        </h3>
        <p className="text-sm text-texto-suave">{ayuda}</p>
      </div>

      {tarjetas.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tarjetas.map((foto, posicion) => (
            <li
              key={foto.clave}
              className={cn('flex flex-col gap-1 rounded-control border p-1.5', foto.error ? 'border-peligro' : 'border-borde')}
            >
              <div className="relative aspect-square overflow-hidden rounded-control bg-marca-50">
                <img src={foto.vista} alt={`Foto ${posicion + 1}`} className="size-full object-cover" />
                {conPortada && posicion === 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-marca-700 px-2 py-0.5 text-xs font-semibold text-white">
                    Portada
                  </span>
                )}
              </div>
              {foto.error && <p className="text-xs break-words text-peligro">No subió: {foto.error}</p>}
              <div className="flex items-center justify-between">
                <Button
                  variante="fantasma"
                  tamano="sm"
                  className="px-2"
                  aria-label={`Mover antes la foto ${posicion + 1}`}
                  disabled={ocupado || foto.indice === 0}
                  onClick={() => foto.mover(foto.indice - 1)}
                >
                  <ArrowLeft aria-hidden className="size-4" />
                </Button>
                {conPortada && (
                  <Button
                    variante="fantasma"
                    tamano="sm"
                    className="px-2"
                    aria-label={`Poner de portada la foto ${posicion + 1}`}
                    title="Poner de portada"
                    disabled={ocupado || foto.indice === 0}
                    onClick={() => foto.mover(0)}
                  >
                    <Star aria-hidden className="size-4" />
                  </Button>
                )}
                <Button
                  variante="fantasma"
                  tamano="sm"
                  className="px-2"
                  aria-label={`Mover después la foto ${posicion + 1}`}
                  disabled={ocupado || foto.indice === foto.cantidad - 1}
                  onClick={() => foto.mover(foto.indice + 1)}
                >
                  <ArrowRight aria-hidden className="size-4" />
                </Button>
                <Button
                  variante="fantasma"
                  tamano="sm"
                  className="px-2"
                  aria-label={`Quitar la foto ${posicion + 1}`}
                  disabled={ocupado}
                  onClick={foto.quitar}
                >
                  <Trash2 aria-hidden className="size-4 text-peligro" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={entrada}
        type="file"
        accept={ACEPTAR_FOTO}
        multiple
        className="sr-only"
        aria-label="Elegir fotos"
        tabIndex={-1}
        onChange={(evento) => {
          props.onElegir(Array.from(evento.target.files ?? []));
          evento.target.value = '';
        }}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variante="secundario"
          icono={<ImagePlus aria-hidden className="size-4" />}
          disabled={ocupado || total >= maximo}
          onClick={() => entrada.current?.click()}
        >
          Agregar fotos
        </Button>
        {puedeReintentar && hayFallidas && (
          <Button
            variante="secundario"
            icono={<RotateCw aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={props.onReintentar}
          >
            Reintentar las que fallaron
          </Button>
        )}
      </div>
    </section>
  );
}
