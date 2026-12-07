import { ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { urlArchivoPublico } from '../../config/env';
import { useEliminarImagenGaleria, useSubirImagenGaleria } from '../../hooks/useGaleria';
import { useToast } from '../../hooks/useToast';
import { archivoFotoSchema } from '../../schemas/foto.schema';
import { extraerMensajeError } from '../../services/api';
import type { CampoImagenGaleria } from '../../types/galeria.types';
import { cn } from '../../utils/cn';
import { ACEPTAR_FOTO, comprimirFoto } from '../../utils/fotos';

interface GestorImagenGaleriaProps {
  publicacionId: number;
  campo: CampoImagenGaleria;
  etiqueta: string;
  ayuda: string;
  imagenUrl: string | null;
  // Proporción de la vista previa.
  claseVista?: string;
}

// Imagen pública de la galería: se reduce en el navegador (máx. 1600 px) y se sube al instante.
export function GestorImagenGaleria({
  publicacionId,
  campo,
  etiqueta,
  ayuda,
  imagenUrl,
  claseVista = 'aspect-[4/3]',
}: GestorImagenGaleriaProps) {
  const toast = useToast();
  const entrada = useRef<HTMLInputElement>(null);
  const subida = useSubirImagenGaleria();
  const eliminacion = useEliminarImagenGaleria();
  const [preparando, setPreparando] = useState(false);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const ocupado = preparando || subida.isPending;

  async function alElegir(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0];
    evento.target.value = '';
    if (!elegido) return;
    setError(null);
    setPreparando(true);
    const archivo = await comprimirFoto(elegido);
    setPreparando(false);
    const validacion = archivoFotoSchema.safeParse(archivo);
    if (!validacion.success) {
      setError(validacion.error.issues[0]?.message ?? 'La imagen no es válida');
      return;
    }
    setProgreso(0);
    subida.mutate(
      { id: publicacionId, campo, archivo: validacion.data, alProgresar: setProgreso },
      {
        onSuccess: () => toast.exito(imagenUrl ? 'Imagen reemplazada' : 'Imagen cargada'),
        onError: (falla) => setError(extraerMensajeError(falla)),
        onSettled: () => setProgreso(null),
      },
    );
  }

  function eliminar() {
    eliminacion.mutate(
      { id: publicacionId, campo },
      {
        onSuccess: () => toast.exito('Imagen eliminada'),
        onError: (falla) => toast.error(extraerMensajeError(falla)),
        onSettled: () => setConfirmando(false),
      },
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm font-medium text-texto">{etiqueta}</p>
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        disabled={ocupado}
        className={cn(
          'relative flex w-full items-center justify-center overflow-hidden rounded-control border border-dashed border-marca-100 bg-marca-50 text-marca-700',
          'transition-colors hover:border-marca-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento-500',
          claseVista,
        )}
        aria-label={imagenUrl ? `Cambiar ${etiqueta.toLowerCase()}` : `Subir ${etiqueta.toLowerCase()}`}
      >
        {imagenUrl ? (
          <img src={urlArchivoPublico(imagenUrl)} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-sm font-medium">
            <ImagePlus aria-hidden className="size-6" />
            Elegir imagen
          </span>
        )}
      </button>
      <input ref={entrada} type="file" accept={ACEPTAR_FOTO} className="sr-only" tabIndex={-1} onChange={alElegir} />
      <div className="flex flex-wrap gap-2">
        <Button
          variante={imagenUrl ? 'secundario' : 'primario'}
          tamano="sm"
          cargando={ocupado}
          disabled={eliminacion.isPending}
          onClick={() => entrada.current?.click()}
        >
          {imagenUrl ? 'Cambiar' : 'Subir'}
        </Button>
        {imagenUrl && (
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<Trash2 aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={() => setConfirmando(true)}
          >
            Quitar
          </Button>
        )}
      </div>
      {progreso !== null && (
        <div
          role="progressbar"
          aria-label={`Progreso de la subida: ${etiqueta}`}
          aria-valuenow={progreso}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded-full bg-marca-50"
        >
          <div className="h-full bg-marca-700 transition-[width]" style={{ width: `${progreso}%` }} />
        </div>
      )}
      <p className="text-xs text-texto-suave">{ayuda}</p>
      {error && <Alert tono="error">{error}</Alert>}
      <ConfirmDialog
        abierto={confirmando}
        titulo="Quitar imagen"
        textoConfirmar="Quitar"
        variante="peligro"
        cargando={eliminacion.isPending}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}
      >
        La imagen se eliminará del servidor. Puedes subir otra cuando quieras.
      </ConfirmDialog>
    </div>
  );
}
