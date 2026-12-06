import { Download, ExternalLink, FileCheck2, FileUp, RefreshCw } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { TIPOS_ARCHIVO_CONSENTIMIENTO } from '../../config/mascotas';
import { useSubirConsentimiento } from '../../hooks/useMascotas';
import { useToast } from '../../hooks/useToast';
import { archivoConsentimientoSchema } from '../../schemas/consentimiento.schema';
import { extraerMensajeError } from '../../services/api';
import { obtenerArchivoConsentimiento } from '../../services/mascotas.service';
import type { Mascota } from '../../types/mascotas.types';
import { ACEPTAR_CONSENTIMIENTO, descargarBlob, formatearTamano } from '../../utils/archivos';
import { cn } from '../../utils/cn';
import { formatearFechaHora } from '../../utils/fechas';

const VIDA_URL_TEMPORAL_MS = 60_000;

interface SubidaEnCurso {
  nombre: string;
  tamano: number;
  porcentaje: number;
}

export function SeccionConsentimiento({ mascota }: { mascota: Mascota }) {
  const idTitulo = useId();
  const toast = useToast();
  const subir = useSubirConsentimiento();
  const selector = useRef<HTMLInputElement>(null);

  const [subida, setSubida] = useState<SubidaEnCurso | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [pendienteReemplazo, setPendienteReemplazo] = useState<File | null>(null);
  const [abriendo, setAbriendo] = useState<'ver' | 'descargar' | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const { consentimiento } = mascota;
  const puedeSubir = mascota.activo && subida === null;

  async function enviar(archivo: File) {
    setSubida({ nombre: archivo.name, tamano: archivo.size, porcentaje: 0 });
    try {
      const resultado = await subir.mutateAsync({
        id: mascota.id,
        archivo,
        alProgresar: (porcentaje) => setSubida((actual) => (actual ? { ...actual, porcentaje } : actual)),
      });
      toast.exito(resultado.reemplazado ? 'Consentimiento reemplazado' : 'Consentimiento cargado');
    } catch (error: unknown) {
      setErrorArchivo(extraerMensajeError(error));
    } finally {
      setSubida(null);
    }
  }

  // Valida tipo y tamaño antes de enviar; si ya hay un archivo, pide confirmar el reemplazo.
  function alElegir(archivo: File | undefined) {
    if (selector.current) selector.current.value = '';
    if (!archivo) return;
    const validacion = archivoConsentimientoSchema.safeParse(archivo);
    if (!validacion.success) {
      setErrorArchivo(validacion.error.issues[0]?.message ?? 'El archivo no es válido');
      return;
    }
    setErrorArchivo(null);
    if (consentimiento.tieneConsentimiento) {
      setPendienteReemplazo(archivo);
    } else {
      void enviar(archivo);
    }
  }

  function alSoltar(evento: DragEvent<HTMLDivElement>) {
    evento.preventDefault();
    setArrastrando(false);
    if (puedeSubir) alElegir(evento.dataTransfer.files[0]);
  }

  // La pestaña se abre en el mismo clic (para que no la bloqueen) y luego recibe el archivo autenticado.
  async function ver() {
    const pestana = window.open('', '_blank');
    if (!pestana) {
      toast.error('El navegador bloqueó la pestaña nueva. Permite ventanas emergentes o usa Descargar.');
      return;
    }
    pestana.opener = null;
    pestana.document.title = 'Abriendo consentimiento…';
    setAbriendo('ver');
    try {
      const { blob } = await obtenerArchivoConsentimiento(mascota.id, false);
      const url = URL.createObjectURL(blob);
      pestana.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), VIDA_URL_TEMPORAL_MS);
    } catch (error: unknown) {
      pestana.close();
      toast.error(extraerMensajeError(error));
    } finally {
      setAbriendo(null);
    }
  }

  async function descargar() {
    setAbriendo('descargar');
    try {
      const { blob, nombre } = await obtenerArchivoConsentimiento(mascota.id, true);
      descargarBlob(blob, nombre ?? `consentimiento-${mascota.id}.${consentimiento.tipo ?? 'pdf'}`);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    } finally {
      setAbriendo(null);
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5" aria-labelledby={idTitulo} role="region">
      <div className="flex flex-col gap-1">
        <h2 id={idTitulo} className="text-base font-bold text-texto">
          Consentimiento informado
        </h2>
        <p className="text-sm text-texto-suave">PDF, JPG o PNG de máximo 5 MB.</p>
      </div>

      <input
        ref={selector}
        type="file"
        accept={ACEPTAR_CONSENTIMIENTO}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(evento) => alElegir(evento.target.files?.[0])}
      />

      {consentimiento.tieneConsentimiento ? (
        <div className="flex items-start gap-3 rounded-control border border-exito/20 bg-exito-50 p-3.5">
          <FileCheck2 aria-hidden className="mt-0.5 size-5 shrink-0 text-exito" />
          <div className="flex min-w-0 flex-col gap-0.5 text-sm">
            <p className="font-semibold text-green-900">
              Consentimiento cargado
              {consentimiento.tipo ? ` (${TIPOS_ARCHIVO_CONSENTIMIENTO[consentimiento.tipo]})` : ''}
            </p>
            {consentimiento.fechaCarga && (
              <p className="text-green-900/80">El {formatearFechaHora(consentimiento.fechaCarga)}</p>
            )}
          </div>
        </div>
      ) : (
        <div
          onDragOver={(evento) => {
            evento.preventDefault();
            if (puedeSubir) setArrastrando(true);
          }}
          onDragLeave={() => setArrastrando(false)}
          onDrop={alSoltar}
          className={cn(
            'flex flex-col items-center gap-3 rounded-control border-2 border-dashed px-4 py-6 text-center transition-colors',
            arrastrando ? 'border-marca-700 bg-marca-50' : 'border-marca-100 bg-fondo',
          )}
        >
          <FileUp aria-hidden className="size-7 text-marca-700" />
          <p className="max-w-xs text-sm text-texto">
            Aún no hay consentimiento. Sube el documento firmado o tómale una foto desde el celular.
          </p>
          {subida === null && (
            <Button
              icono={<FileUp aria-hidden className="size-4" />}
              disabled={!puedeSubir}
              onClick={() => selector.current?.click()}
            >
              Subir consentimiento
            </Button>
          )}
        </div>
      )}

      {subida && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-texto">{subida.nombre}</span>
            <span className="shrink-0 text-texto-suave">
              {subida.porcentaje < 100 ? `${subida.porcentaje} %` : 'Verificando…'} · {formatearTamano(subida.tamano)}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso de la subida"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={subida.porcentaje}
            className="h-2 overflow-hidden rounded-full bg-marca-50"
          >
            <div
              className="h-full rounded-full bg-marca-700 transition-[width] duration-200"
              style={{ width: `${subida.porcentaje}%` }}
            />
          </div>
        </div>
      )}

      {errorArchivo && <Alert tono="error">{errorArchivo}</Alert>}

      {!mascota.activo && (
        <Alert tono="info">
          La mascota está inactiva. Puedes ver y descargar su consentimiento, pero para cargar uno nuevo primero
          debes reactivarla.
        </Alert>
      )}

      {consentimiento.tieneConsentimiento && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            variante="secundario"
            icono={<ExternalLink aria-hidden className="size-4" />}
            cargando={abriendo === 'ver'}
            disabled={abriendo !== null}
            onClick={() => void ver()}
          >
            Ver
          </Button>
          <Button
            variante="secundario"
            icono={<Download aria-hidden className="size-4" />}
            cargando={abriendo === 'descargar'}
            disabled={abriendo !== null}
            onClick={() => void descargar()}
          >
            Descargar
          </Button>
          {subida === null && (
            <Button
              variante="fantasma"
              icono={<RefreshCw aria-hidden className="size-4" />}
              disabled={!puedeSubir}
              onClick={() => selector.current?.click()}
            >
              Reemplazar archivo
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        abierto={pendienteReemplazo !== null}
        titulo="¿Reemplazar el consentimiento?"
        textoConfirmar="Reemplazar archivo"
        onCancelar={() => setPendienteReemplazo(null)}
        onConfirmar={() => {
          const archivo = pendienteReemplazo;
          setPendienteReemplazo(null);
          if (archivo) void enviar(archivo);
        }}
      >
        <p>
          El archivo actual se eliminará y quedará <span className="font-medium">{pendienteReemplazo?.name}</span> en
          su lugar. Esta acción no se puede deshacer.
        </p>
      </ConfirmDialog>
    </Card>
  );
}
