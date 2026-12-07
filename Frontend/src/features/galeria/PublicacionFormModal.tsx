import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { useActualizarPublicacion, useCrearPublicacion, useGaleria } from '../../hooks/useGaleria';
import { useToast } from '../../hooks/useToast';
import {
  publicacionSchema,
  type PublicacionFormularioEntrada,
  type PublicacionFormularioSalida,
} from '../../schemas/galeria.schema';
import type { PublicacionGaleria, TipoPublicacion } from '../../types/galeria.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { analizarEnlaceVideo, NOMBRE_PLATAFORMA, portadaYoutube } from '../../utils/enlaces';
import { GestorImagenGaleria } from './GestorImagenGaleria';

const CAMPOS = ['titulo', 'descripcion', 'videoUrl', 'visiblePublico'] as const;

const OPCIONES_TIPO: Array<{ valor: TipoPublicacion; etiqueta: string }> = [
  { valor: 'ANTES_DESPUES', etiqueta: 'Antes y después' },
  { valor: 'VIDEO', etiqueta: 'Video' },
];

const VACIO: PublicacionFormularioEntrada = {
  tipo: 'ANTES_DESPUES',
  titulo: '',
  descripcion: '',
  videoUrl: '',
  visiblePublico: true,
};

const aFormulario = (publicacion: PublicacionGaleria): PublicacionFormularioEntrada => ({
  tipo: publicacion.tipo,
  titulo: publicacion.titulo,
  descripcion: publicacion.descripcion ?? '',
  videoUrl: publicacion.videoUrl ?? '',
  visiblePublico: publicacion.visiblePublico,
});

interface PublicacionFormModalProps {
  abierto: boolean;
  // null = crear; un id = editar esa publicación.
  publicacionId: number | null;
  onCerrar: () => void;
}

export function PublicacionFormModal({ abierto, publicacionId, onCerrar }: PublicacionFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const galeria = useGaleria();
  const crear = useCrearPublicacion();
  const actualizar = useActualizarPublicacion();
  // Tras crear, el modal sigue abierto en modo edición para cargar las imágenes.
  const [idActual, setIdActual] = useState<number | null>(publicacionId);
  const publicacion = galeria.data?.find((item) => item.id === idActual) ?? null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PublicacionFormularioEntrada, unknown, PublicacionFormularioSalida>({
    resolver: zodResolver(publicacionSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    setIdActual(publicacionId);
    const inicial = galeria.data?.find((item) => item.id === publicacionId);
    reset(inicial ? aFormulario(inicial) : VACIO);
    // Solo al abrir: los cambios del listado (p. ej. una imagen nueva) no deben borrar lo que se está escribiendo.
  }, [abierto, publicacionId, reset]);

  const tipo = watch('tipo');
  const videoUrl = watch('videoUrl');
  const visible = watch('visiblePublico');
  const video = tipo === 'VIDEO' ? analizarEnlaceVideo(videoUrl) : null;

  const enviar = handleSubmit(async (datos) => {
    try {
      if (publicacion) {
        const { tipo: _tipo, ...cambios } = datos;
        const guardada = await actualizar.mutateAsync({ id: publicacion.id, datos: cambios });
        reset(aFormulario(guardada));
        toast.exito('Publicación actualizada');
        onCerrar();
        return;
      }
      const creada = await crear.mutateAsync(datos);
      reset(aFormulario(creada));
      // Un video de YouTube ya está listo (su portada viene de YouTube); los demás siguen con las imágenes.
      if (creada.tipo === 'VIDEO' && creada.plataforma === 'YOUTUBE') {
        toast.exito('Video publicado');
        onCerrar();
        return;
      }
      setIdActual(creada.id);
      toast.exito(creada.tipo === 'VIDEO' ? 'Video creado. Puedes agregar una portada.' : 'Publicación creada. Ahora sube las fotos.');
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  const descripcion = watch('descripcion');
  const editando = publicacion !== null;
  const titulo = editando ? 'Editar publicación' : 'Nueva publicación';

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={titulo}
      descripcion="Contenido público de la sección “Transformaciones y videos”."
      tamano="lg"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            {editando && !isDirty ? 'Listo' : 'Cancelar'}
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting} disabled={editando && !isDirty}>
            {editando ? 'Guardar cambios' : 'Crear publicación'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}

        {editando ? (
          <p className="text-sm text-texto-suave">
            Tipo: <strong className="font-semibold text-texto">{tipo === 'VIDEO' ? 'Video' : 'Antes y después'}</strong>{' '}
            (no se puede cambiar).
          </p>
        ) : (
          <ControlSegmentado
            etiqueta="Tipo de publicación"
            opciones={OPCIONES_TIPO}
            valor={tipo}
            onCambiar={(valor) => setValue('tipo', valor, { shouldDirty: true })}
            anchoCompleto
          />
        )}

        <Input
          etiqueta="Título"
          autoComplete="off"
          maxLength={120}
          placeholder={tipo === 'VIDEO' ? 'Ej.: Así queda Max después del baño' : 'Ej.: Lulú, de enredada a consentida'}
          error={errors.titulo?.message}
          {...register('titulo')}
        />
        <Textarea
          etiqueta="Descripción (opcional)"
          rows={2}
          maxLength={500}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          {...register('descripcion')}
        />

        {tipo === 'VIDEO' && (
          <div className="flex flex-col gap-3">
            <Input
              etiqueta="Enlace del video"
              type="url"
              inputMode="url"
              placeholder="https://youtube.com/shorts/…"
              maxLength={500}
              error={errors.videoUrl?.message}
              ayuda="YouTube, YouTube Shorts, Instagram Reels o TikTok. El video no se sube al servidor."
              {...register('videoUrl')}
            />
            {video && (
              <div className="flex items-center gap-3 rounded-control border border-borde bg-fondo p-3">
                {video.youtubeId ? (
                  <img
                    src={portadaYoutube(video.youtubeId)}
                    alt=""
                    className="h-14 w-24 shrink-0 rounded-md object-cover"
                  />
                ) : null}
                <p className="flex items-center gap-1.5 text-sm text-texto">
                  <CheckCircle2 aria-hidden className="size-4 shrink-0 text-exito" />
                  Enlace de {NOMBRE_PLATAFORMA[video.plataforma]}
                  {video.plataforma === 'YOUTUBE' && (video.vertical ? ' Shorts' : '')} reconocido
                </p>
                <a
                  href={videoUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-medium text-marca-700 hover:underline"
                >
                  Abrir
                  <ExternalLink aria-hidden className="size-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        <Switch
          etiqueta="Visible en la página pública"
          descripcion={
            tipo === 'ANTES_DESPUES'
              ? 'Se publica cuando tenga las dos fotos (antes y después).'
              : 'Puedes ocultarla sin borrarla.'
          }
          activado={visible}
          onCambiar={(valor) => setValue('visiblePublico', valor, { shouldDirty: true })}
        />
      </form>

      {publicacion && publicacion.tipo === 'ANTES_DESPUES' && (
        <section aria-label="Fotos de la transformación" className="mt-6 flex flex-col gap-3 border-t border-borde pt-5">
          <h3 className="text-base font-bold text-texto">Fotos</h3>
          {!publicacion.completa && (
            <Alert tono="info">Sube las dos fotos para que la transformación aparezca en la página.</Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <GestorImagenGaleria
              publicacionId={publicacion.id}
              campo="antes"
              etiqueta="Foto de antes"
              ayuda="JPG, PNG o WEBP hasta 5 MB."
              imagenUrl={publicacion.imagenAntesUrl}
            />
            <GestorImagenGaleria
              publicacionId={publicacion.id}
              campo="despues"
              etiqueta="Foto de después"
              ayuda="Usa el mismo encuadre que la foto de antes."
              imagenUrl={publicacion.imagenDespuesUrl}
            />
          </div>
        </section>
      )}

      {publicacion && publicacion.tipo === 'VIDEO' && publicacion.plataforma !== 'YOUTUBE' && (
        <section aria-label="Portada del video" className="mt-6 flex flex-col gap-3 border-t border-borde pt-5">
          <h3 className="text-base font-bold text-texto">Portada (opcional)</h3>
          <div className="max-w-56">
            <GestorImagenGaleria
              publicacionId={publicacion.id}
              campo="miniatura"
              etiqueta="Imagen de portada"
              ayuda="Instagram y TikTok no comparten su portada: sube una captura del video."
              imagenUrl={publicacion.miniaturaUrl}
              claseVista="aspect-[9/16] max-h-80"
            />
          </div>
        </section>
      )}
    </Modal>
  );
}
