import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { GestorFotos, type FotoPendiente } from '../../components/GestorFotos';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import {
  useActualizarNoticia,
  useCrearNoticia,
  useEliminarFotoNoticia,
  useNoticias,
  useReordenarFotosNoticia,
  useSubirFotoNoticia,
  useSubirPortada,
} from '../../hooks/useNoticias';
import { useToast } from '../../hooks/useToast';
import { noticiaSchema, type NoticiaFormularioEntrada, type NoticiaFormularioSalida } from '../../schemas/noticias.schema';
import { extraerMensajeError } from '../../services/api';
import type { Noticia } from '../../types/noticias.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { hoyCalendario } from '../../utils/fechas';
import { comprimirFoto, validarFoto } from '../../utils/fotos';
import { MAXIMO_FOTOS_NOTICIA } from '../../utils/noticias';
import { PortadaNoticia, type PortadaPendiente } from './PortadaNoticia';
import { SelectorRecomendacion } from './SelectorRecomendacion';
import { VistaVideo } from './VistaVideo';

const CAMPOS = ['titulo', 'resumen', 'contenido', 'videoUrl', 'fechaPublicacion'] as const;

const vacio = (): NoticiaFormularioEntrada => ({
  titulo: '',
  resumen: '',
  contenido: '',
  videoUrl: '',
  fechaPublicacion: hoyCalendario(),
  visiblePublico: true,
  tipoRecomendacion: 'NINGUNO',
  recomendacionId: null,
});

const aFormulario = (noticia: Noticia): NoticiaFormularioEntrada => ({
  titulo: noticia.titulo,
  resumen: noticia.resumen,
  contenido: noticia.contenido,
  videoUrl: noticia.videoUrl ?? '',
  fechaPublicacion: noticia.fechaPublicacion,
  visiblePublico: noticia.visiblePublico,
  tipoRecomendacion: noticia.recomendacion?.tipo ?? 'NINGUNO',
  recomendacionId: noticia.recomendacion?.id ?? null,
});

interface NoticiaFormModalProps {
  // null = crear; un id = editar. El modal se monta solo mientras está abierto.
  noticiaId: number | null;
  onCerrar: () => void;
}

export function NoticiaFormModal({ noticiaId, onCerrar }: NoticiaFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const noticias = useNoticias();
  const crear = useCrearNoticia();
  const actualizar = useActualizarNoticia();
  const subir = useSubirPortada();
  const subirFoto = useSubirFotoNoticia();
  const reordenarFotos = useReordenarFotosNoticia();
  const quitarFoto = useEliminarFotoNoticia();
  const [fotos, setFotos] = useState<FotoPendiente[]>([]);
  // Una vez creada, todo lo que sigue es edición: reintentar la portada nunca duplica la noticia.
  const [idActual, setIdActual] = useState(noticiaId);
  const [pendiente, setPendiente] = useState<PortadaPendiente | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const noticia = noticias.data?.find((item) => item.id === idActual) ?? null;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NoticiaFormularioEntrada, unknown, NoticiaFormularioSalida>({
    resolver: zodResolver(noticiaSchema),
    defaultValues: noticia ? aFormulario(noticia) : vacio(),
  });

  // Libera la vista previa al cambiarla o al cerrar.
  const vista = useRef<string | null>(null);
  useEffect(() => {
    if (vista.current && vista.current !== pendiente?.vista) URL.revokeObjectURL(vista.current);
    vista.current = pendiente?.vista ?? null;
  }, [pendiente]);
  useEffect(
    () => () => {
      if (vista.current) URL.revokeObjectURL(vista.current);
    },
    [],
  );

  const vistasFotos = useRef(fotos);
  vistasFotos.current = fotos;
  useEffect(() => () => vistasFotos.current.forEach((foto) => URL.revokeObjectURL(foto.vista)), []);

  // Sube de una en una, en el orden elegido. Las que fallan quedan en pantalla con su motivo.
  async function subirFotos(id: number, lote: FotoPendiente[]): Promise<boolean> {
    setSubiendo(true);
    let completas = true;
    for (const foto of lote) {
      try {
        await subirFoto.mutateAsync({ id, archivo: foto.archivo });
        URL.revokeObjectURL(foto.vista);
        setFotos((lista) => lista.filter((item) => item.clave !== foto.clave));
      } catch (error: unknown) {
        completas = false;
        const motivo = extraerMensajeError(error);
        setFotos((lista) => lista.map((item) => (item.clave === foto.clave ? { ...item, error: motivo } : item)));
        toast.error(`La noticia está guardada, pero "${foto.archivo.name}" no subió: ${motivo}`);
      }
    }
    setSubiendo(false);
    return completas;
  }

  async function elegirFotos(archivos: File[]) {
    const cupo = MAXIMO_FOTOS_NOTICIA - (noticia?.imagenes.length ?? 0) - fotos.length;
    if (archivos.length > cupo) toast.error(`Máximo ${MAXIMO_FOTOS_NOTICIA} fotos adicionales`);
    const nuevas: FotoPendiente[] = [];
    for (const original of archivos.slice(0, cupo)) {
      const archivo = await comprimirFoto(original);
      const problema = validarFoto(archivo);
      if (problema) {
        toast.error(`"${original.name}": ${problema}`);
        continue;
      }
      nuevas.push({ clave: crypto.randomUUID(), archivo, vista: URL.createObjectURL(archivo), error: null });
    }
    if (nuevas.length === 0) return;
    setFotos((lista) => [...lista, ...nuevas]);
    if (idActual !== null) await subirFotos(idActual, nuevas);
  }

  const alFallar = (error: unknown) => toast.error(extraerMensajeError(error));

  async function subirPortada(id: number, portada: PortadaPendiente): Promise<boolean> {
    setSubiendo(true);
    try {
      await subir.mutateAsync({ id, archivo: portada.archivo });
      setPendiente(null);
      return true;
    } catch (error: unknown) {
      const motivo = extraerMensajeError(error);
      setPendiente({ ...portada, error: motivo });
      toast.error(`La noticia está guardada, pero la portada no subió: ${motivo}`);
      return false;
    } finally {
      setSubiendo(false);
    }
  }

  async function elegir(original: File) {
    const archivo = await comprimirFoto(original);
    const problema = validarFoto(archivo);
    if (problema) {
      toast.error(problema);
      return;
    }
    const portada = { archivo, vista: URL.createObjectURL(archivo), error: null };
    setPendiente(portada);
    // Con la noticia ya guardada (tras un fallo), la nueva imagen sube de inmediato.
    if (idActual !== null) await subirPortada(idActual, portada);
  }

  const enviar = handleSubmit(async (datos) => {
    try {
      if (idActual !== null) {
        await actualizar.mutateAsync({ id: idActual, datos });
        toast.exito('Cambios guardados');
        onCerrar();
        return;
      }
      const creada = await crear.mutateAsync(datos);
      setIdActual(creada.id);
      reset(aFormulario(creada));
      // Ambas se intentan aunque una falle; el modal solo se cierra si todo subió.
      const portadaLista = !pendiente || (await subirPortada(creada.id, pendiente));
      const fotosListas = await subirFotos(creada.id, fotos);
      if (portadaLista && fotosListas) {
        toast.exito('Noticia guardada');
        onCerrar();
      }
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  const trabajando = isSubmitting || subiendo;
  const editando = idActual !== null;

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={editando ? 'Editar noticia' : 'Nueva noticia'}
      descripcion="Se publica en la sección de noticias y consejos."
      tamano="lg"
      bloqueado={trabajando}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={trabajando}>
            {editando && !isDirty ? 'Listo' : 'Cancelar'}
          </Button>
          <Button type="submit" form={idFormulario} cargando={trabajando} disabled={editando && !isDirty}>
            {editando ? 'Guardar cambios' : 'Guardar noticia'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
          {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
          <Input etiqueta="Título" autoComplete="off" maxLength={120} error={errors.titulo?.message} {...register('titulo')} />
          <Textarea
            etiqueta="Resumen"
            rows={2}
            maxLength={220}
            longitudActual={watch('resumen').length}
            ayuda="Frase corta que se ve en las tarjetas."
            error={errors.resumen?.message}
            {...register('resumen')}
          />
          <Textarea
            etiqueta="Contenido"
            rows={9}
            maxLength={10_000}
            longitudActual={watch('contenido').length}
            ayuda="Deja una línea en blanco entre párrafos."
            error={errors.contenido?.message}
            {...register('contenido')}
          />
          <Input
            etiqueta="Video (opcional)"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://youtu.be/…"
            ayuda="YouTube, Shorts, Instagram Reels o TikTok."
            error={errors.videoUrl?.message}
            {...register('videoUrl')}
          />
          <VistaVideo enlace={watch('videoUrl')} />
          <Input
            etiqueta="Fecha de publicación"
            type="date"
            ayuda="Si es futura, la noticia aparece sola ese día."
            error={errors.fechaPublicacion?.message}
            {...register('fechaPublicacion')}
          />
          <SelectorRecomendacion
            tipo={watch('tipoRecomendacion')}
            itemId={watch('recomendacionId')}
            actual={noticia?.recomendacion ?? null}
            error={errors.recomendacionId?.message}
            onCambiar={(tipo, itemId) => {
              setValue('tipoRecomendacion', tipo, { shouldDirty: true });
              setValue('recomendacionId', itemId, { shouldDirty: true });
            }}
          />
          <Switch
            etiqueta="Visible en la página pública"
            descripcion="Puedes ocultarla sin borrarla."
            activado={watch('visiblePublico')}
            onCambiar={(valor) => setValue('visiblePublico', valor, { shouldDirty: true })}
          />
        </form>

        <div className="border-t border-borde pt-5">
          <PortadaNoticia
            noticiaId={idActual}
            imagenUrl={noticia?.imagenUrl ?? null}
            pendiente={pendiente}
            ocupado={trabajando}
            onElegir={(archivo) => void elegir(archivo)}
            onDescartar={() => setPendiente(null)}
            onReintentar={() => {
              if (idActual !== null && pendiente) void subirPortada(idActual, pendiente);
            }}
          />
        </div>

        <div className="border-t border-borde pt-5">
          <GestorFotos
            titulo="Fotos adicionales"
            ayuda="Se muestran dentro del artículo. JPG, PNG o WEBP hasta 5 MB."
            maximo={MAXIMO_FOTOS_NOTICIA}
            guardadas={noticia?.imagenes ?? []}
            pendientes={fotos}
            ocupado={trabajando || reordenarFotos.isPending || quitarFoto.isPending}
            puedeReintentar={idActual !== null}
            onElegir={(archivos) => void elegirFotos(archivos)}
            onOrdenar={(ids) => {
              if (idActual !== null) reordenarFotos.mutate({ id: idActual, ids }, { onError: alFallar });
            }}
            onQuitar={(imagenId) => {
              if (idActual !== null) quitarFoto.mutate({ id: idActual, imagenId }, { onError: alFallar });
            }}
            onCambiarPendientes={setFotos}
            onReintentar={() => {
              if (idActual !== null) void subirFotos(idActual, fotos.filter((foto) => foto.error));
            }}
          />
        </div>
      </div>
    </Modal>
  );
}
