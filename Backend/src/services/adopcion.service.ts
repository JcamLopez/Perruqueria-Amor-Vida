import type { Prisma } from '@prisma/client';
import { CAMPO_FOTO_ADOPCION, CARPETA_IMAGENES_ADOPCION } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type { AnimalAdopcionInput, EstadoAdopcionInput } from '../schemas/adopcion.schema.js';
import type { ReordenarGaleriaInput } from '../schemas/galeria.schema.js';
import {
  generarNombreImagen,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import type { ImagenRecibida } from './imagenes-catalogo.service.js';
import { mapearAnimalAdopcion, mapearAnimalPublico } from './mapeos.js';
import { almacenamiento } from './almacenamiento.service.js';

export const MAXIMO_FOTOS_ADOPCION = 5;

const CON_FOTOS = {
  fotos: { orderBy: [{ orden: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.AnimalAdopcionInclude;

const ORDEN_LISTADO = [{ orden: 'asc' }, { id: 'desc' }] satisfies Prisma.AnimalAdopcionOrderByWithRelationInput[];

async function obtenerEntidad(id: number) {
  const animal = await prisma.animalAdopcion.findUnique({ where: { id }, include: CON_FOTOS });
  if (!animal) {
    throw new NotFoundError('El animal solicitado no existe');
  }
  return animal;
}

async function borrarArchivo(nombre: string): Promise<void> {
  await almacenamiento.eliminar(CARPETA_IMAGENES_ADOPCION, nombre);
}

function exigirListaCompleta(ids: number[], existentes: Array<{ id: number }>, mensaje: string): void {
  const conocidos = new Set(existentes.map((item) => item.id));
  if (ids.length !== conocidos.size || ids.some((id) => !conocidos.has(id))) {
    throw new ValidationError(mensaje, [{ campo: 'ids', mensaje: 'Recarga la página e inténtalo de nuevo' }]);
  }
}

export async function listarAnimales() {
  const animales = await prisma.animalAdopcion.findMany({ include: CON_FOTOS, orderBy: ORDEN_LISTADO });
  return animales.map(mapearAnimalAdopcion);
}

// Lo único que se publica: disponible, visible y activo.
const PUBLICADO = { estado: 'DISPONIBLE', visiblePublico: true, activo: true } as const;

export async function hayAnimalesPublicos(): Promise<boolean> {
  return (await prisma.animalAdopcion.count({ where: PUBLICADO })) > 0;
}

export async function listarAnimalesPublicos() {
  const animales = await prisma.animalAdopcion.findMany({
    where: PUBLICADO,
    include: CON_FOTOS,
    orderBy: ORDEN_LISTADO,
  });
  return animales.map(mapearAnimalPublico);
}

export async function obtenerAnimal(id: number) {
  return mapearAnimalAdopcion(await obtenerEntidad(id));
}

export async function crearAnimal({ visiblePublico, ...datos }: AnimalAdopcionInput) {
  // Los nuevos quedan de primeros.
  const primero = await prisma.animalAdopcion.aggregate({ _min: { orden: true } });
  const creado = await prisma.animalAdopcion.create({
    data: { ...datos, visiblePublico: visiblePublico ?? true, orden: (primero._min.orden ?? 1) - 1 },
    include: CON_FOTOS,
  });
  return mapearAnimalAdopcion(creado);
}

export async function actualizarAnimal(id: number, { visiblePublico, ...datos }: AnimalAdopcionInput) {
  await obtenerEntidad(id);
  const actualizado = await prisma.animalAdopcion.update({
    where: { id },
    data: { ...datos, ...(visiblePublico !== undefined ? { visiblePublico } : {}) },
    include: CON_FOTOS,
  });
  return mapearAnimalAdopcion(actualizado);
}

export async function cambiarEstadoAnimal(id: number, { estado, visiblePublico, activo }: EstadoAdopcionInput) {
  await obtenerEntidad(id);
  const actualizado = await prisma.animalAdopcion.update({
    where: { id },
    data: {
      ...(estado !== undefined ? { estado } : {}),
      ...(visiblePublico !== undefined ? { visiblePublico } : {}),
      ...(activo !== undefined ? { activo } : {}),
    },
    include: CON_FOTOS,
  });
  return mapearAnimalAdopcion(actualizado);
}

export async function reordenarAnimales({ ids }: ReordenarGaleriaInput) {
  const existentes = await prisma.animalAdopcion.findMany({ select: { id: true } });
  exigirListaCompleta(ids, existentes, 'La lista debe incluir todos los animales, sin repetir');
  await prisma.$transaction(
    ids.map((id, indice) => prisma.animalAdopcion.update({ where: { id }, data: { orden: indice + 1 } })),
  );
  return listarAnimales();
}

// Borrado físico (es una vitrina, sin historial) junto con todas sus fotos.
export async function eliminarAnimal(id: number): Promise<void> {
  // Las rutas se leen antes: al borrar el animal, sus filas de fotos se eliminan en cascada.
  const { fotos } = await obtenerEntidad(id);
  await prisma.animalAdopcion.delete({ where: { id } });
  await Promise.all(fotos.map((foto) => borrarArchivo(foto.ruta)));
}

export async function agregarFoto(id: number, archivo: ImagenRecibida | undefined) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la foto', [
      { campo: CAMPO_FOTO_ADOPCION, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  await obtenerEntidad(id);

  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión, MIME y tamaño).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  // Se sube antes de la transacción para no retener el bloqueo mientras responde el almacén.
  const nombre = await almacenamiento.guardar(
    CARPETA_IMAGENES_ADOPCION,
    generarNombreImagen(`adopcion-${id}`, tipoReal),
    archivo.buffer,
  );

  await prisma.$transaction(async (tx) => {
    // Escribir primero la fila del animal la bloquea: dos subidas a la vez no superan el máximo.
    await tx.animalAdopcion.update({ where: { id }, data: { actualizadoEn: new Date() } });
    const { _count, _max } = await tx.fotoAdopcion.aggregate({
      where: { animalId: id },
      _count: true,
      _max: { orden: true },
    });
    if (_count >= MAXIMO_FOTOS_ADOPCION) {
      throw new ReglaNegocioError(`Cada animal admite máximo ${MAXIMO_FOTOS_ADOPCION} fotos`);
    }
    await tx.fotoAdopcion.create({ data: { animalId: id, ruta: nombre, orden: (_max.orden ?? 0) + 1 } });
    // ReadCommitted: el conteo ve lo que confirmó quien tenía el bloqueo.
  }, { isolationLevel: 'ReadCommitted' }).catch(async (error: unknown) => {
    // La foto no quedó registrada: no se deja el archivo huérfano.
    await borrarArchivo(nombre);
    throw error;
  });
  return obtenerAnimal(id);
}

export async function reordenarFotos(id: number, { ids }: ReordenarGaleriaInput) {
  const { fotos } = await obtenerEntidad(id);
  exigirListaCompleta(ids, fotos, 'La lista debe incluir todas las fotos del animal, sin repetir');
  await prisma.$transaction(
    ids.map((fotoId, indice) => prisma.fotoAdopcion.update({ where: { id: fotoId }, data: { orden: indice + 1 } })),
  );
  return obtenerAnimal(id);
}

export async function eliminarFoto(id: number, fotoId: number) {
  const foto = (await obtenerEntidad(id)).fotos.find((item) => item.id === fotoId);
  if (!foto) {
    throw new NotFoundError('La foto no existe');
  }
  await prisma.fotoAdopcion.delete({ where: { id: fotoId } });
  await borrarArchivo(foto.ruta);
  return obtenerAnimal(id);
}
