import { ArrowLeft, ArrowRight, ExternalLink, Eye, EyeOff, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Badge } from '../../components/ui/Badge';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { urlArchivoPublico } from '../../config/env';
import { NoticiaFormModal } from '../../features/noticias/NoticiaFormModal';
import { useEliminarNoticia, useNoticias, useReordenarNoticias, useVisibilidadNoticia } from '../../hooks/useNoticias';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Noticia } from '../../types/noticias.types';
import { portadaYoutube } from '../../utils/enlaces';
import { formatearFechaCalendario } from '../../utils/fechas';
import { ETIQUETA_RECOMENDACION } from '../../utils/noticias';

// Misma cadena de respaldo que las tarjetas públicas.
function miniatura(noticia: Noticia): string {
  if (noticia.imagenUrl) return urlArchivoPublico(noticia.imagenUrl);
  if (noticia.youtubeId) return portadaYoutube(noticia.youtubeId);
  return urlArchivoPublico(noticia.imagenes[0]?.url ?? '');
}

function EstadoNoticia({ noticia }: { noticia: Noticia }) {
  if (!noticia.activo) return <Badge tono="neutro">Inactiva</Badge>;
  if (!noticia.visiblePublico) return <Badge tono="neutro">Oculta</Badge>;
  if (noticia.programada) return <Badge tono="acento">Programada</Badge>;
  return <Badge tono="exito">Visible</Badge>;
}

export function NoticiasPage() {
  const toast = useToast();
  const consulta = useNoticias();
  const reordenar = useReordenarNoticias();
  const visibilidad = useVisibilidadNoticia();
  const eliminacion = useEliminarNoticia();
  // null = cerrado.
  const [modal, setModal] = useState<{ id: number | null } | null>(null);
  const [eliminando, setEliminando] = useState<Noticia | null>(null);
  const noticias = consulta.data ?? [];
  const ocupado = reordenar.isPending || visibilidad.isPending;

  const alFallar = (falla: unknown) => toast.error(extraerMensajeError(falla));

  function mover(indice: number, direccion: -1 | 1) {
    const ids = noticias.map((noticia) => noticia.id);
    ids.splice(indice + direccion, 0, ...ids.splice(indice, 1));
    reordenar.mutate(ids, { onError: alFallar });
  }

  function alternarVisibilidad(noticia: Noticia) {
    visibilidad.mutate(
      { id: noticia.id, visible: !noticia.visiblePublico },
      {
        onSuccess: (guardada) => toast.exito(guardada.visiblePublico ? 'Noticia visible' : 'Noticia oculta'),
        onError: alFallar,
      },
    );
  }

  function eliminar() {
    if (!eliminando) return;
    eliminacion.mutate(eliminando.id, {
      onSuccess: () => toast.exito('Noticia eliminada'),
      onError: alFallar,
      onSettled: () => setEliminando(null),
    });
  }

  return (
    <>
      <MetaPrivada titulo="Noticias" />
      <EncabezadoPagina
        titulo="Noticias"
        descripcion="Novedades y consejos de la página pública, ordenados de la más reciente a la más antigua."
        accion={
          <Button icono={<Plus aria-hidden className="size-4" />} onClick={() => setModal({ id: null })}>
            Nueva noticia
          </Button>
        }
      />
      <EstadoConsulta
        cargando={consulta.isPending}
        error={consulta.isError ? extraerMensajeError(consulta.error) : null}
        vacio={noticias.length === 0}
        textoCargando="Cargando noticias"
        mensajeVacio="Aún no hay noticias."
        onReintentar={() => void consulta.refetch()}
      >
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {noticias.map((noticia, indice) => {
            // El orden manual solo desempata noticias del mismo día.
            const mismaFecha = (otra: Noticia | undefined) => otra?.fechaPublicacion === noticia.fechaPublicacion;
            const antes = mismaFecha(noticias[indice - 1]);
            const despues = mismaFecha(noticias[indice + 1]);
            const publicada = noticia.activo && noticia.visiblePublico && !noticia.programada;
            return (
              <li key={noticia.id}>
                <Card className="flex h-full flex-col overflow-hidden">
                  <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-marca-50 text-marca-700">
                    {noticia.imagenUrl || noticia.youtubeId || noticia.imagenes[0] ? (
                      <img
                        src={miniatura(noticia)}
                        alt={`Portada de ${noticia.titulo}`}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <Newspaper aria-hidden className="size-10" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex flex-col gap-1">
                      <h2 className="line-clamp-2 text-lg font-bold break-words text-texto">{noticia.titulo}</h2>
                      <p className="text-sm text-texto-suave">{formatearFechaCalendario(noticia.fechaPublicacion)}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <EstadoNoticia noticia={noticia} />
                      {noticia.recomendacion && (
                        <Badge tono="acento">
                          {ETIQUETA_RECOMENDACION[noticia.recomendacion.tipo]}: {noticia.recomendacion.nombre}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-auto flex flex-col gap-2 border-t border-borde pt-3">
                      {publicada && (
                        <a
                          href={`/noticias/${noticia.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className={clasesBoton('secundario', 'sm')}
                        >
                          <ExternalLink aria-hidden className="size-4" />
                          Ver en la página
                        </a>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variante="secundario"
                          tamano="sm"
                          icono={
                            noticia.visiblePublico ? (
                              <EyeOff aria-hidden className="size-4" />
                            ) : (
                              <Eye aria-hidden className="size-4" />
                            )
                          }
                          disabled={ocupado}
                          onClick={() => alternarVisibilidad(noticia)}
                        >
                          {noticia.visiblePublico ? 'Ocultar' : 'Mostrar'}
                        </Button>
                        <Button
                          variante="secundario"
                          tamano="sm"
                          icono={<Pencil aria-hidden className="size-4" />}
                          onClick={() => setModal({ id: noticia.id })}
                        >
                          Editar
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex">
                          {(antes || despues) && (
                            <>
                              <Button
                                variante="fantasma"
                                tamano="sm"
                                aria-label={`Mover antes: ${noticia.titulo}`}
                                disabled={ocupado || !antes}
                                onClick={() => mover(indice, -1)}
                              >
                                <ArrowLeft aria-hidden className="size-4" />
                              </Button>
                              <Button
                                variante="fantasma"
                                tamano="sm"
                                aria-label={`Mover después: ${noticia.titulo}`}
                                disabled={ocupado || !despues}
                                onClick={() => mover(indice, 1)}
                              >
                                <ArrowRight aria-hidden className="size-4" />
                              </Button>
                            </>
                          )}
                        </div>
                        <Button
                          variante="fantasma"
                          tamano="sm"
                          icono={<Trash2 aria-hidden className="size-4" />}
                          onClick={() => setEliminando(noticia)}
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
      </EstadoConsulta>

      {modal && <NoticiaFormModal noticiaId={modal.id} onCerrar={() => setModal(null)} />}
      <ConfirmDialog
        abierto={eliminando !== null}
        titulo="Eliminar noticia"
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={eliminacion.isPending}
        onConfirmar={eliminar}
        onCancelar={() => setEliminando(null)}
      >
        Se eliminará “{eliminando?.titulo}” con su portada, y su enlace dejará de funcionar. Si solo quieres quitarla de la
        página, usa Ocultar.
      </ConfirmDialog>
    </>
  );
}
