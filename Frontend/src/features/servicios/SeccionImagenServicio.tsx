import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { urlArchivoPublico } from '../../config/env';
import { imagenServicioSchema } from '../../schemas/servicios.schema';
import { ACEPTAR_IMAGEN_CATALOGO, formatearTamano } from '../../utils/archivos';
import { cn } from '../../utils/cn';

// Estado de la imagen dentro del formulario. Los cambios se envían al guardar el servicio.
export type ImagenFormulario =
  | { tipo: 'actual'; url: string }
  | { tipo: 'nueva'; archivo: File }
  | { tipo: 'ninguna' };

interface SeccionImagenServicioProps {
  valor: ImagenFormulario;
  onCambiar: (valor: ImagenFormulario) => void;
  // URL de la imagen guardada (para poder deshacer un cambio).
  urlGuardada: string | null;
  nombreServicio: string;
  deshabilitado?: boolean;
}

export function SeccionImagenServicio({
  valor,
  onCambiar,
  urlGuardada,
  nombreServicio,
  deshabilitado = false,
}: SeccionImagenServicioProps) {
  const selector = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const archivoNuevo = valor.tipo === 'nueva' ? valor.archivo : null;
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);

  // La URL temporal se crea y se libera dentro del mismo efecto.
  useEffect(() => {
    if (!archivoNuevo) {
      setVistaPrevia(null);
      return;
    }
    const url = URL.createObjectURL(archivoNuevo);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [archivoNuevo]);

  const urlMostrada = vistaPrevia ?? (valor.tipo === 'actual' ? urlArchivoPublico(valor.url) : null);

  function alElegir(archivo: File | undefined) {
    if (selector.current) selector.current.value = '';
    if (!archivo) return;
    const validacion = imagenServicioSchema.safeParse(archivo);
    if (!validacion.success) {
      setError(validacion.error.issues[0]?.message ?? 'La imagen no es válida');
      return;
    }
    setError(null);
    onCambiar({ tipo: 'nueva', archivo });
  }

  function alSoltar(evento: DragEvent<HTMLDivElement>) {
    evento.preventDefault();
    setArrastrando(false);
    if (!deshabilitado) alElegir(evento.dataTransfer.files[0]);
  }

  function quitar() {
    setError(null);
    onCambiar({ tipo: 'ninguna' });
  }

  function deshacer() {
    setError(null);
    onCambiar(urlGuardada ? { tipo: 'actual', url: urlGuardada } : { tipo: 'ninguna' });
  }

  const cambioPendiente = valor.tipo === 'nueva' || (valor.tipo === 'ninguna' && urlGuardada !== null);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-texto">Imagen (opcional)</span>

      <input
        ref={selector}
        type="file"
        accept={ACEPTAR_IMAGEN_CATALOGO}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(evento) => alElegir(evento.target.files?.[0])}
      />

      <div
        onDragOver={(evento) => {
          evento.preventDefault();
          if (!deshabilitado) setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={alSoltar}
        className={cn(
          'flex flex-col gap-3 rounded-control border-2 border-dashed p-3 sm:flex-row sm:items-center',
          arrastrando ? 'border-marca-700 bg-marca-50' : 'border-marca-100 bg-fondo',
        )}
      >
        <div className="flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden rounded-control border border-borde bg-superficie sm:w-36">
          {urlMostrada ? (
            <img
              src={urlMostrada}
              alt={`Vista previa de la imagen de ${nombreServicio || 'el servicio'}`}
              className="size-full object-cover"
            />
          ) : (
            <ImagePlus aria-hidden className="size-7 text-marca-700/60" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm text-texto-suave">
            {archivoNuevo
              ? `${archivoNuevo.name} · ${formatearTamano(archivoNuevo.size)}. Se guardará al confirmar.`
              : valor.tipo === 'ninguna' && urlGuardada
                ? 'La imagen se quitará al guardar.'
                : 'JPG, PNG o WEBP de máximo 2 MB. Puedes arrastrarla aquí.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variante="secundario"
              tamano="sm"
              icono={
                urlMostrada ? (
                  <RefreshCw aria-hidden className="size-4" />
                ) : (
                  <ImagePlus aria-hidden className="size-4" />
                )
              }
              disabled={deshabilitado}
              onClick={() => selector.current?.click()}
            >
              {urlMostrada ? 'Cambiar imagen' : 'Elegir imagen'}
            </Button>
            {urlMostrada && (
              <Button
                variante="fantasma"
                tamano="sm"
                icono={<Trash2 aria-hidden className="size-4" />}
                disabled={deshabilitado}
                onClick={quitar}
              >
                Quitar
              </Button>
            )}
            {cambioPendiente && (
              <Button variante="fantasma" tamano="sm" disabled={deshabilitado} onClick={deshacer}>
                Deshacer
              </Button>
            )}
          </div>
        </div>
      </div>

      {error && <Alert tono="error">{error}</Alert>}
    </div>
  );
}
