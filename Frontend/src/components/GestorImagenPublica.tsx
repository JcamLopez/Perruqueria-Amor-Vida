import { ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { urlArchivoPublico } from '../config/env';
import { useToast } from '../hooks/useToast';
import { archivoFotoSchema } from '../schemas/foto.schema';
import { extraerMensajeError } from '../services/api';
import { cn } from '../utils/cn';
import { ACEPTAR_FOTO, comprimirFoto } from '../utils/fotos';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';

export interface GestorImagenPublicaProps {
  onSubir: (archivo: File, alProgresar: (porcentaje: number) => void) => Promise<unknown>;
  onQuitar: () => Promise<unknown>;
  etiqueta: string;
  ayuda: string;
  imagenUrl: string | null;
  // Proporción de la vista previa.
  claseVista?: string;
}

// Imagen pública (galería y ganadores): se reduce en el navegador (máx. 1600 px) y se sube al instante.
export function GestorImagenPublica({
  onSubir,
  onQuitar,
  etiqueta,
  ayuda,
  imagenUrl,
  claseVista = 'aspect-[4/3]',
}: GestorImagenPublicaProps) {
  const toast = useToast();
  const entrada = useRef<HTMLInputElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [quitando, setQuitando] = useState(false);
  const ocupado = preparando || progreso !== null;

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
    try {
      await onSubir(validacion.data, setProgreso);
      toast.exito(imagenUrl ? 'Imagen reemplazada' : 'Imagen cargada');
    } catch (falla: unknown) {
      setError(extraerMensajeError(falla));
    } finally {
      setProgreso(null);
    }
  }

  async function eliminar() {
    setQuitando(true);
    try {
      await onQuitar();
      toast.exito('Imagen eliminada');
    } catch (falla: unknown) {
      toast.error(extraerMensajeError(falla));
    } finally {
      setQuitando(false);
      setConfirmando(false);
    }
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
          disabled={quitando}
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
        cargando={quitando}
        onConfirmar={() => void eliminar()}
        onCancelar={() => setConfirmando(false)}
      >
        La imagen se eliminará del servidor. Puedes subir otra cuando quieras.
      </ConfirmDialog>
    </div>
  );
}
