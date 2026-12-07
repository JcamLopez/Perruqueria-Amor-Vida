import { Camera, Maximize2, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useEliminarFoto, useSubirFoto } from '../hooks/useFotos';
import { useToast } from '../hooks/useToast';
import { archivoFotoSchema } from '../schemas/foto.schema';
import { extraerMensajeError } from '../services/api';
import type { DestinoFoto } from '../services/fotos.service';
import { cn } from '../utils/cn';
import { ACEPTAR_FOTO, comprimirFoto } from '../utils/fotos';
import { FotoPrivada } from './FotoPrivada';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { VisorFoto } from './VisorFoto';

interface GestorFotoProps {
  destino: DestinoFoto;
  fotoUrl: string | null;
  // Texto alternativo y título del visor.
  alt: string;
  tituloVisor: string;
  // Contenido cuando aún no hay foto.
  sinFoto: ReactNode;
  // Forma de la vista previa (ej. "size-32 rounded-full").
  claseVista: string;
  // Motivo por el que no se puede cargar una foto nueva (se sigue pudiendo ver y eliminar).
  bloqueoCarga?: string | null;
  textoEliminar: string;
  // Vertical para tarjetas angostas (foto arriba y controles debajo).
  vertical?: boolean;
}

// Subir, ver ampliada, reemplazar o eliminar una foto privada.
export function GestorFoto({
  destino,
  fotoUrl,
  alt,
  tituloVisor,
  sinFoto,
  claseVista,
  bloqueoCarga = null,
  vertical = false,
  textoEliminar,
}: GestorFotoProps) {
  const toast = useToast();
  const entrada = useRef<HTMLInputElement>(null);
  const subida = useSubirFoto();
  const eliminacion = useEliminarFoto();
  const [preparando, setPreparando] = useState(false);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viendo, setViendo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const ocupado = preparando || subida.isPending;

  async function alElegir(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0];
    evento.target.value = '';
    if (!elegido) return;
    setError(null);
    setPreparando(true);
    // Las fotos del celular se reducen antes de enviarlas (máx. 1600 px).
    const archivo = await comprimirFoto(elegido);
    setPreparando(false);
    const validacion = archivoFotoSchema.safeParse(archivo);
    if (!validacion.success) {
      setError(validacion.error.issues[0]?.message ?? 'La foto no es válida');
      return;
    }
    setProgreso(0);
    subida.mutate(
      { destino, archivo: validacion.data, alProgresar: setProgreso },
      {
        onSuccess: (resultado) => toast.exito(resultado.reemplazada ? 'Foto reemplazada' : 'Foto cargada'),
        onError: (falla) => setError(extraerMensajeError(falla)),
        onSettled: () => setProgreso(null),
      },
    );
  }

  function eliminar() {
    eliminacion.mutate(destino, {
      onSuccess: () => {
        setConfirmando(false);
        toast.exito('Foto eliminada');
      },
      onError: (falla) => {
        setConfirmando(false);
        toast.error(extraerMensajeError(falla));
      },
    });
  }

  return (
    <div className={cn('flex flex-col gap-4', !vertical && 'sm:flex-row sm:items-center')}>
      {fotoUrl ? (
        <button
          type="button"
          onClick={() => setViendo(true)}
          className={cn(
            'group relative self-center rounded-control focus-visible:ring-2 focus-visible:ring-acento',
            !vertical && 'sm:self-auto',
          )}
          aria-label={`Ampliar ${alt.toLowerCase()}`}
        >
          <FotoPrivada url={fotoUrl} alt={alt} className={claseVista} />
          <span className="absolute right-1 bottom-1 flex size-7 items-center justify-center rounded-full bg-superficie text-marca-700 shadow">
            <Maximize2 aria-hidden className="size-4" />
          </span>
        </button>
      ) : (
        <span className={cn('flex items-center justify-center self-center', !vertical && 'sm:self-auto', claseVista)}>
          {sinFoto}
        </span>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <input ref={entrada} type="file" accept={ACEPTAR_FOTO} className="sr-only" tabIndex={-1} onChange={alElegir} />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            variante={fotoUrl ? 'secundario' : 'primario'}
            icono={<Camera aria-hidden className="size-4" />}
            cargando={ocupado}
            disabled={bloqueoCarga !== null || eliminacion.isPending}
            onClick={() => entrada.current?.click()}
          >
            {fotoUrl ? 'Cambiar foto' : 'Subir foto'}
          </Button>
          {fotoUrl && (
            <Button
              variante="fantasma"
              icono={<Trash2 aria-hidden className="size-4" />}
              disabled={ocupado}
              onClick={() => setConfirmando(true)}
            >
              Eliminar
            </Button>
          )}
        </div>
        {progreso !== null && (
          <div
            role="progressbar"
            aria-label="Progreso de la subida"
            aria-valuenow={progreso}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-marca-50"
          >
            <div className="h-full bg-marca-700 transition-[width]" style={{ width: `${progreso}%` }} />
          </div>
        )}
        <p className="text-xs text-texto-suave">
          {bloqueoCarga ?? 'JPG, PNG o WEBP hasta 5 MB. Las fotos grandes se reducen automáticamente.'}
        </p>
        {error && <Alert tono="error">{error}</Alert>}
      </div>

      <VisorFoto url={viendo ? fotoUrl : null} titulo={tituloVisor} alt={alt} onCerrar={() => setViendo(false)} />
      <ConfirmDialog
        abierto={confirmando}
        titulo="Eliminar foto"
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={eliminacion.isPending}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}
      >
        {textoEliminar}
      </ConfirmDialog>
    </div>
  );
}
