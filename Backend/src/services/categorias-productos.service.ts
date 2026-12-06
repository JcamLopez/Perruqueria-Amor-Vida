import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError } from '../errors/index.js';
import type {
  ActualizarCategoriaInput,
  CrearCategoriaInput,
  ListarCategoriasQuery,
} from '../schemas/categorias-productos.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { mapearCategoria } from './mapeos.js';

type CategoriaPublica = ReturnType<typeof mapearCategoria>;

const CON_CONTEO = { _count: { select: { productos: true } } } satisfies Prisma.CategoriaProductoInclude;

async function obtenerCategoriaEntidad(id: number) {
  const categoria = await prisma.categoriaProducto.findUnique({ where: { id } });
  if (!categoria) {
    throw new NotFoundError('La categoría solicitada no existe');
  }
  return categoria;
}

// La intercalación de MySQL no distingue mayúsculas: "shampoo" y "Shampoo" son el mismo nombre.
async function validarNombreDisponible(nombre: string, idActual?: number): Promise<void> {
  const existente = await prisma.categoriaProducto.findFirst({
    where: { nombre, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    select: { id: true },
  });
  if (existente) {
    throw new ConflictoError(`Ya existe una categoría llamada «${nombre}»`, 'NOMBRE_DUPLICADO', [
      { campo: 'nombre', mensaje: 'Ya existe una categoría con este nombre' },
    ]);
  }
}

async function publicar(id: number): Promise<CategoriaPublica> {
  return mapearCategoria(await prisma.categoriaProducto.findUniqueOrThrow({ where: { id }, include: CON_CONTEO }));
}

export async function listarCategorias(
  consulta: ListarCategoriasQuery,
): Promise<ResultadoPaginado<CategoriaPublica>> {
  const filtro: Prisma.CategoriaProductoWhereInput = {};
  if (consulta.activo !== undefined) filtro.activo = consulta.activo;
  if (consulta.busqueda) {
    filtro.OR = [{ nombre: { contains: consulta.busqueda } }, { descripcion: { contains: consulta.busqueda } }];
  }
  const [total, categorias] = await prisma.$transaction([
    prisma.categoriaProducto.count({ where: filtro }),
    prisma.categoriaProducto.findMany({
      where: filtro,
      include: consulta.conConteo ? CON_CONTEO : undefined,
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);
  return { datos: categorias.map(mapearCategoria), total, pagina: consulta.pagina, porPagina: consulta.porPagina };
}

export async function crearCategoria(datos: CrearCategoriaInput): Promise<CategoriaPublica> {
  await validarNombreDisponible(datos.nombre);
  const categoria = await prisma.categoriaProducto.create({
    data: { nombre: datos.nombre, descripcion: datos.descripcion ?? null, activo: datos.activo },
  });
  return publicar(categoria.id);
}

export async function actualizarCategoria(id: number, datos: ActualizarCategoriaInput): Promise<CategoriaPublica> {
  await obtenerCategoriaEntidad(id);
  await validarNombreDisponible(datos.nombre, id);
  await prisma.categoriaProducto.update({
    where: { id },
    data: { nombre: datos.nombre, descripcion: datos.descripcion ?? null },
  });
  return publicar(id);
}

// Borrado lógico. Los productos de una categoría desactivada se conservan tal como están.
export async function cambiarEstadoCategoria(id: number, activo: boolean): Promise<CategoriaPublica> {
  await obtenerCategoriaEntidad(id);
  await prisma.categoriaProducto.update({ where: { id }, data: { activo } });
  return publicar(id);
}
