import type { Prisma } from '@prisma/client';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_FOTO_NOTICIA, CAMPO_IMAGEN_NOTICIA, CARPETA_IMAGENES_NOTICIAS } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import type {
  EstadoNoticiaInput,
  ListarNoticiasPublicasQuery,
  NoticiaInput,
  TipoRecomendacion,
} from '../schemas/noticias.schema.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import { limitesVencimiento } from '../utils/inventario.js';
import { diaAFecha, diaDeNegocio, estaVigente, fechaADia, mejorPromocionDeItem } from '../utils/promociones.js';
import { generarSlug } from '../utils/slug.js';
import type { ImagenRecibida } from './imagenes-catalogo.service.js';
import { mapearItemPublico, mapearNoticiaResumen, urlPortadaNoticia, videoPublicoNoticia } from './mapeos.js';

export const MAXIMO_FOTOS_NOTICIA = 5;

const CON_IMAGENES = {
  imagenes: { orderBy: [{ orden: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.NoticiaInclude;

const CON_ITEM = {
  ...CON_IMAGENES,
  servicio: { select: { id: true, nombre: true, activo: true } },
  paquete: { select: { id: true, nombre: true, activo: true } },
  producto: { select: { id: true, nombre: true, activo: true } },
} satisfies Prisma.NoticiaInclude;

type NoticiaConItem = Prisma.NoticiaGetPayload<{ include: typeof CON_ITEM }>;

// Más recientes primero; el orden manual solo desempata las del mismo día.
const ORDEN_LISTADO = [
  { fechaPublicacion: 'desc' },
  { orden: 'asc' },
  { id: 'desc' },
] satisfies Prisma.NoticiaOrderByWithRelationInput[];

// Publicada = activa, visible y con su fecha (hora de Colombia) ya cumplida.
const publicada = (): Prisma.NoticiaWhereInput => ({
  activo: true,
  visiblePublico: true,
  fechaPublicacion: { lte: diaAFecha(diaDeNegocio()) },
});

function mapearNoticia(noticia: NoticiaConItem) {
  const vinculo = (
    [
      ['SERVICIO', noticia.servicio],
      ['PAQUETE', noticia.paquete],
      ['PRODUCTO', noticia.producto],
    ] as const
  ).find(([, item]) => item !== null);
  return {
    id: noticia.id,
    ...mapearNoticiaResumen(noticia),
    // En el panel la portada es solo la que se subió, sin respaldos.
    imagenUrl: urlPortadaNoticia(noticia.imagenRuta),
    contenido: noticia.contenido,
    videoUrl: noticia.videoUrl,
    imagenes: noticia.imagenes.map((imagen) => ({ id: imagen.id, url: urlPortadaNoticia(imagen.ruta) })),
    recomendacion: vinculo?.[1]
      ? { tipo: vinculo[0], id: vinculo[1].id, nombre: vinculo[1].nombre, activo: vinculo[1].activo }
      : null,
    programada: fechaADia(noticia.fechaPublicacion) > diaDeNegocio(),
    orden: noticia.orden,
    visiblePublico: noticia.visiblePublico,
    activo: noticia.activo,
  };
}

async function obtenerEntidad(id: number): Promise<NoticiaConItem> {
  const noticia = await prisma.noticia.findUnique({ where: { id }, include: CON_ITEM });
  if (!noticia) {
    throw new NotFoundError('La noticia solicitada no existe');
  }
  return noticia;
}

async function borrarArchivo(nombre: string | null): Promise<void> {
  const ruta = nombre ? resolverRutaConfinada(CARPETA_IMAGENES_NOTICIAS, nombre) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

const idActual = (noticia: NoticiaConItem, tipo: TipoRecomendacion) =>
  ({ SERVICIO: noticia.servicioId, PAQUETE: noticia.paqueteId, PRODUCTO: noticia.productoId })[tipo];

// Traduce la recomendación a las tres columnas. Solo se puede elegir un ítem activo, pero al editar
// se conserva el que ya estaba aunque lo hayan desactivado después.
async function columnasRecomendacion(recomendacion: NoticiaInput['recomendacion'], anterior?: NoticiaConItem) {
  const columnas = { servicioId: null as number | null, paqueteId: null as number | null, productoId: null as number | null };
  if (!recomendacion) return columnas;
  const { tipo, id } = recomendacion;
  if (!anterior || idActual(anterior, tipo) !== id) {
    const where = { id, activo: true };
    const total = await {
      SERVICIO: () => prisma.servicio.count({ where }),
      PAQUETE: () => prisma.paquete.count({ where }),
      PRODUCTO: () => prisma.producto.count({ where }),
    }[tipo]();
    if (total === 0) {
      throw new ValidationError('El ítem recomendado no existe o está inactivo', [
        { campo: 'recomendacion', mensaje: 'Elige otro ítem o deja la noticia sin recomendación' },
      ]);
    }
  }
  columnas[{ SERVICIO: 'servicioId', PAQUETE: 'paqueteId', PRODUCTO: 'productoId' }[tipo] as keyof typeof columnas] = id;
  return columnas;
}

async function slugDisponible(titulo: string): Promise<string> {
  const base = generarSlug(titulo);
  const usados = new Set(
    (await prisma.noticia.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((n) => n.slug),
  );
  let slug = base;
  for (let sufijo = 2; usados.has(slug); sufijo += 1) slug = `${base}-${sufijo}`;
  return slug;
}

export async function listarNoticias() {
  const noticias = await prisma.noticia.findMany({ include: CON_ITEM, orderBy: ORDEN_LISTADO });
  return noticias.map(mapearNoticia);
}

export async function obtenerNoticia(id: number) {
  return mapearNoticia(await obtenerEntidad(id));
}

// Opciones del selector: no requiere permisos del catálogo y solo expone nombres.
export async function listarRecomendables() {
  const consulta = { where: { activo: true }, select: { id: true, nombre: true }, orderBy: { nombre: 'asc' } } as const;
  const [SERVICIO, PAQUETE, PRODUCTO] = await Promise.all([
    prisma.servicio.findMany(consulta),
    prisma.paquete.findMany(consulta),
    prisma.producto.findMany(consulta),
  ]);
  return { SERVICIO, PAQUETE, PRODUCTO };
}

export async function crearNoticia({ recomendacion, fechaPublicacion, visiblePublico, ...datos }: NoticiaInput) {
  const columnas = await columnasRecomendacion(recomendacion);
  const primera = await prisma.noticia.aggregate({ _min: { orden: true } });
  const creada = await prisma.noticia.create({
    data: {
      ...datos,
      ...columnas,
      slug: await slugDisponible(datos.titulo),
      fechaPublicacion: diaAFecha(fechaPublicacion ?? diaDeNegocio()),
      visiblePublico: visiblePublico ?? true,
      orden: (primera._min.orden ?? 1) - 1,
    },
    include: CON_ITEM,
  });
  return mapearNoticia(creada);
}

export async function actualizarNoticia(
  id: number,
  { recomendacion, fechaPublicacion, visiblePublico, ...datos }: NoticiaInput,
) {
  const anterior = await obtenerEntidad(id);
  const actualizada = await prisma.noticia.update({
    where: { id },
    data: {
      ...datos,
      ...(await columnasRecomendacion(recomendacion, anterior)),
      ...(fechaPublicacion !== undefined ? { fechaPublicacion: diaAFecha(fechaPublicacion) } : {}),
      ...(visiblePublico !== undefined ? { visiblePublico } : {}),
    },
    include: CON_ITEM,
  });
  return mapearNoticia(actualizada);
}

export async function cambiarEstadoNoticia(id: number, { visiblePublico, activo }: EstadoNoticiaInput) {
  await obtenerEntidad(id);
  const actualizada = await prisma.noticia.update({
    where: { id },
    data: {
      ...(visiblePublico !== undefined ? { visiblePublico } : {}),
      ...(activo !== undefined ? { activo } : {}),
    },
    include: CON_ITEM,
  });
  return mapearNoticia(actualizada);
}

export async function reordenarNoticias({ ids }: ReordenarGaleriaInput) {
  const existentes = new Set((await prisma.noticia.findMany({ select: { id: true } })).map((n) => n.id));
  if (ids.length !== existentes.size || ids.some((id) => !existentes.has(id))) {
    throw new ValidationError('La lista debe incluir todas las noticias, sin repetir', [
      { campo: 'ids', mensaje: 'Recarga la página e inténtalo de nuevo' },
    ]);
  }
  await prisma.$transaction(ids.map((id, indice) => prisma.noticia.update({ where: { id }, data: { orden: indice + 1 } })));
  return listarNoticias();
}

// Borrado físico junto con la portada y las fotos adicionales.
export async function eliminarNoticia(id: number): Promise<void> {
  // Las rutas se leen y los archivos se borran antes del delete: la cascada elimina las filas de fotos.
  const { imagenRuta, imagenes } = await obtenerEntidad(id);
  await Promise.all([imagenRuta, ...imagenes.map((imagen) => imagen.ruta)].map(borrarArchivo));
  await prisma.noticia.delete({ where: { id } });
}

function exigirImagen(archivo: ImagenRecibida | undefined, campo: string) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la imagen', [
      { campo, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión, MIME y tamaño).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  return { buffer: archivo.buffer, tipo: tipoReal };
}

export async function guardarPortada(id: number, archivo: ImagenRecibida | undefined) {
  const { buffer, tipo } = exigirImagen(archivo, CAMPO_IMAGEN_NOTICIA);
  const noticia = await obtenerEntidad(id);
  await mkdir(CARPETA_IMAGENES_NOTICIAS, { recursive: true });
  const nombre = generarNombreImagen(`noticia-${id}`, tipo);
  await writeFile(join(CARPETA_IMAGENES_NOTICIAS, nombre), buffer, { flag: 'wx' });

  const actualizada = await prisma.noticia.update({ where: { id }, data: { imagenRuta: nombre }, include: CON_ITEM });
  await borrarArchivo(noticia.imagenRuta);
  return { reemplazada: noticia.imagenRuta !== null, noticia: mapearNoticia(actualizada) };
}

export async function eliminarPortada(id: number) {
  const noticia = await obtenerEntidad(id);
  if (!noticia.imagenRuta) {
    throw new NotFoundError('La noticia no tiene portada');
  }
  const actualizada = await prisma.noticia.update({ where: { id }, data: { imagenRuta: null }, include: CON_ITEM });
  await borrarArchivo(noticia.imagenRuta);
  return mapearNoticia(actualizada);
}

export async function agregarFoto(id: number, archivo: ImagenRecibida | undefined) {
  const { buffer, tipo } = exigirImagen(archivo, CAMPO_FOTO_NOTICIA);
  await obtenerEntidad(id);
  await mkdir(CARPETA_IMAGENES_NOTICIAS, { recursive: true });
  const nombre = generarNombreImagen(`noticia-${id}-foto`, tipo);

  await prisma.$transaction(async (tx) => {
    // Escribir primero la fila de la noticia la bloquea: dos subidas a la vez no superan el máximo.
    await tx.noticia.update({ where: { id }, data: { actualizadoEn: new Date() } });
    const { _count, _max } = await tx.imagenNoticia.aggregate({
      where: { noticiaId: id },
      _count: true,
      _max: { orden: true },
    });
    if (_count >= MAXIMO_FOTOS_NOTICIA) {
      throw new ReglaNegocioError(`Cada noticia admite máximo ${MAXIMO_FOTOS_NOTICIA} fotos adicionales`);
    }
    await tx.imagenNoticia.create({ data: { noticiaId: id, ruta: nombre, orden: (_max.orden ?? 0) + 1 } });
    await writeFile(join(CARPETA_IMAGENES_NOTICIAS, nombre), buffer, { flag: 'wx' });
    // ReadCommitted: el conteo ve lo que confirmó quien tenía el bloqueo.
  }, { isolationLevel: 'ReadCommitted' });
  return obtenerNoticia(id);
}

export async function reordenarFotos(id: number, { ids }: ReordenarGaleriaInput) {
  const { imagenes } = await obtenerEntidad(id);
  const conocidas = new Set(imagenes.map((imagen) => imagen.id));
  if (ids.length !== conocidas.size || ids.some((imagenId) => !conocidas.has(imagenId))) {
    throw new ValidationError('La lista debe incluir todas las fotos de la noticia, sin repetir', [
      { campo: 'ids', mensaje: 'Recarga la página e inténtalo de nuevo' },
    ]);
  }
  await prisma.$transaction(
    ids.map((imagenId, indice) => prisma.imagenNoticia.update({ where: { id: imagenId }, data: { orden: indice + 1 } })),
  );
  return obtenerNoticia(id);
}

export async function eliminarFoto(id: number, imagenId: number) {
  const imagen = (await obtenerEntidad(id)).imagenes.find((item) => item.id === imagenId);
  if (!imagen) {
    throw new NotFoundError('La foto no existe');
  }
  await prisma.imagenNoticia.delete({ where: { id: imagenId } });
  await borrarArchivo(imagen.ruta);
  return obtenerNoticia(id);
}

export async function listarNoticiasPublicas({ pagina, porPagina }: ListarNoticiasPublicasQuery) {
  const where = publicada();
  const [total, noticias] = await Promise.all([
    prisma.noticia.count({ where }),
    prisma.noticia.findMany({ where, include: CON_IMAGENES, orderBy: ORDEN_LISTADO, skip: (pagina - 1) * porPagina, take: porPagina }),
  ]);
  return { datos: noticias.map(mapearNoticiaResumen), total, pagina, porPagina };
}

export async function listarRutasNoticias(): Promise<string[]> {
  const noticias = await prisma.noticia.findMany({ where: publicada(), select: { slug: true }, orderBy: ORDEN_LISTADO });
  return noticias.map((noticia) => `/noticias/${noticia.slug}`);
}

// Ítem recomendado con las mismas reglas de publicación del catálogo; null si ya no es público.
async function recomendacionPublica(
  noticia: { servicioId: number | null; paqueteId: number | null; productoId: number | null },
  instante = new Date(),
) {
  const publicado = { activo: true, visiblePublico: true } as const;
  let tipo: TipoRecomendacion;
  let item: Parameters<typeof mapearItemPublico>[0] | null;

  if (noticia.servicioId !== null) {
    tipo = 'SERVICIO';
    item = await prisma.servicio.findFirst({ where: { ...publicado, id: noticia.servicioId } });
  } else if (noticia.paqueteId !== null) {
    tipo = 'PAQUETE';
    item = await prisma.paquete.findFirst({
      where: { ...publicado, id: noticia.paqueteId, servicios: { every: { servicio: { activo: true } } } },
    });
  } else if (noticia.productoId !== null) {
    tipo = 'PRODUCTO';
    const { hoy } = limitesVencimiento(instante);
    const producto = await prisma.producto.findFirst({
      where: {
        ...publicado,
        id: noticia.productoId,
        categoria: { activo: true },
        OR: [{ fechaVencimiento: null }, { fechaVencimiento: { gte: hoy } }],
      },
    });
    item = producto && { ...producto, precio: producto.precioVenta };
  } else {
    return null;
  }
  if (!item) return null;

  const promociones = await prisma.promocion.findMany({ where: publicado, orderBy: { nombre: 'asc' } });
  const vigentes = promociones.filter((promocion) => estaVigente(promocion, instante));
  const { nombre, precio, imagenUrl, promocion } = mapearItemPublico(
    item,
    mejorPromocionDeItem(vigentes, tipo, item.id, item.precio),
    0,
  );
  return { tipo, id: item.id, nombre, precio, imagenUrl, promocion };
}

export async function obtenerNoticiaPublica(slug: string) {
  // Ocultas, inactivas y programadas responden igual que las inexistentes.
  const noticia = await prisma.noticia.findFirst({ where: { ...publicada(), slug }, include: CON_IMAGENES });
  if (!noticia) {
    throw new NotFoundError('Esta noticia no está disponible');
  }
  return {
    ...mapearNoticiaResumen(noticia),
    contenido: noticia.contenido,
    // El artículo muestra solo la portada real; el video y las fotos van aparte.
    imagenUrl: urlPortadaNoticia(noticia.imagenRuta),
    video: videoPublicoNoticia(noticia.videoUrl),
    imagenes: noticia.imagenes.map((imagen) => urlPortadaNoticia(imagen.ruta)),
    recomendacion: await recomendacionPublica(noticia),
  };
}
