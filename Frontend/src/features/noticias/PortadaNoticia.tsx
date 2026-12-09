import { ImagePlus, RotateCw, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { GestorImagenPublica } from '../../components/GestorImagenPublica';
import { Button } from '../../components/ui/Button';
import { useEliminarPortada, useSubirPortada } from '../../hooks/useNoticias';
import { ACEPTAR_FOTO } from '../../utils/fotos';

// Portada elegida que todavía no está en el servidor.
export interface PortadaPendiente {
  archivo: File;
  vista: string;
  // Motivo por el que no subió.
  error: string | null;
}

interface PortadaNoticiaProps {
  // null mientras la noticia no se haya creado.
  noticiaId: number | null;
  imagenUrl: string | null;
  pendiente: PortadaPendiente | null;
  ocupado: boolean;
  onElegir: (archivo: File) => void;
  onDescartar: () => void;
  onReintentar: () => void;
}

const AYUDA = 'JPG, PNG o WEBP hasta 5 MB. Se ve mejor en horizontal.';

export function PortadaNoticia(props: PortadaNoticiaProps) {
  const { noticiaId, imagenUrl, pendiente, ocupado } = props;
  const entrada = useRef<HTMLInputElement>(null);
  const subir = useSubirPortada();
  const quitar = useEliminarPortada();

  // Noticia guardada y nada por subir: la imagen se gestiona al instante.
  if (noticiaId !== null && !pendiente) {
    return (
      <GestorImagenPublica
        etiqueta="Portada (opcional)"
        ayuda={AYUDA}
        imagenUrl={imagenUrl}
        claseVista="aspect-[16/9]"
        onSubir={(archivo, alProgresar) => subir.mutateAsync({ id: noticiaId, archivo, alProgresar })}
        onQuitar={() => quitar.mutateAsync(noticiaId)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-texto">Portada (opcional)</p>
      {pendiente && (
        <img src={pendiente.vista} alt="Vista previa de la portada" className="aspect-[16/9] w-full rounded-control object-cover" />
      )}
      {pendiente?.error && <p className="text-sm text-peligro">No subió: {pendiente.error}</p>}
      <input
        ref={entrada}
        type="file"
        accept={ACEPTAR_FOTO}
        aria-label="Elegir portada"
        className="sr-only"
        tabIndex={-1}
        onChange={(evento) => {
          const archivo = evento.target.files?.[0];
          evento.target.value = '';
          if (archivo) props.onElegir(archivo);
        }}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variante="secundario"
          icono={<ImagePlus aria-hidden className="size-4" />}
          disabled={ocupado}
          onClick={() => entrada.current?.click()}
        >
          {pendiente ? 'Cambiar imagen' : 'Elegir imagen'}
        </Button>
        {pendiente?.error && noticiaId !== null && (
          <Button
            variante="secundario"
            icono={<RotateCw aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={props.onReintentar}
          >
            Reintentar subida
          </Button>
        )}
        {pendiente && (
          <Button
            variante="fantasma"
            icono={<Trash2 aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={props.onDescartar}
          >
            Descartar
          </Button>
        )}
      </div>
      <p className="text-xs text-texto-suave">{AYUDA}</p>
    </div>
  );
}
