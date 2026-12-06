import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  ListarProductosQuery,
} from '../schemas/productos.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { limitesVencimiento } from '../utils/inventario.js';
import { diaAFecha } from '../utils/promociones.js';
import {
  eliminarImagenCatalogo,
  escribirImagenCatalogo,
  exigirImagen,
  type ImagenRecibida,
} from './imagenes-catalogo.service.js';
import { mapearProducto } from './mapeos.js';
import { obtenerClavesPermisosDeRol } from './permisos.service.js';

type ProductoPublico = ReturnType<typeof mapearProducto>;

const CON_CATEGORIA = { categoria: true } satisfies Prisma.ProductoInclude;

// Quien no gestiona productos (consulta rápida, RF-13) solo ve los activos.
async function puedeVerInactivos(rolId: number): Promise<boolean> {
  return (await obtenerClavesPermisosDeRol(rolId)).includes('productos.gestionar');
}

async function obtenerProductoEntidad(id: number) {
  const producto = await prisma.producto.findUnique({ where: { id }, include: CON_CATEGORIA });
  if (!producto) {
    throw new NotFoundError('El producto solicitado no existe');
  }
  return producto;
}

// Sin índice único en BD; la intercalación de MySQL no distingue mayúsculas.
async function validarNombreDisponible(nombre: string, idActual?: number): Promise<void> {
  const existente = await prisma.producto.findFirst({
    where: { nombre, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    select: { id: true },
  });
  if (existente) {
    throw new ConflictoError(`Ya existe un producto llamado «${nombre}»`, 'NOMBRE_DUPLICADO', [
      { campo: 'nombre', mensaje: 'Ya existe un producto con este nombre' },
    ]);
  }
}

async function obtenerCategoria(id: number) {
  const categoria = await prisma.categoriaProducto.findUnique({ where: { id } });
  if (!categoria) {
    const mensaje = 'La categoría seleccionada no existe';
    throw new ValidationError(mensaje, [{ campo: 'categoriaId', mensaje }]);
  }
  return categoria;
}

function exigirCategoriaActiva(categoria: { nombre: string; activo: boolean }, motivo: string): void {
  if (!categoria.activo) {
    throw new ReglaNegocioError(`La categoría «${categoria.nombre}» está inactiva. ${motivo}`);
  }
}

// Una condición booleana de alerta: true la exige y false la excluye.
function segun(valor: boolean, condicion: Prisma.ProductoWhereInput, negada: Prisma.ProductoWhereInput) {
  return valor ? condicion : negada;
}

function construirFiltro(consulta: ListarProductosQuery): Prisma.ProductoWhereInput {
  const { hoy, limite } = limitesVencimiento();
  const stockMinimo = prisma.producto.fields.stockMinimo;
  const condiciones: Prisma.ProductoWhereInput[] = [];

  if (consulta.categoriaId) condiciones.push({ categoriaId: consulta.categoriaId });
  if (consulta.activo !== undefined) condiciones.push({ activo: consulta.activo });
  if (consulta.visiblePublico !== undefined) condiciones.push({ visiblePublico: consulta.visiblePublico });
  if (consulta.busqueda) {
    const contiene = { contains: consulta.busqueda };
    condiciones.push({ OR: [{ nombre: contiene }, { descripcion: contiene }, { categoria: { nombre: contiene } }] });
  }
  if (consulta.stockBajo !== undefined) {
    condiciones.push(
      segun(consulta.stockBajo, { stockActual: { lte: stockMinimo } }, { stockActual: { gt: stockMinimo } }),
    );
  }
  if (consulta.sinStock !== undefined) {
    condiciones.push(segun(consulta.sinStock, { stockActual: 0 }, { stockActual: { gt: 0 } }));
  }
  if (consulta.proximosAVencer !== undefined) {
    condiciones.push(
      segun(
        consulta.proximosAVencer,
        { fechaVencimiento: { gte: hoy, lte: limite } },
        { OR: [{ fechaVencimiento: null }, { fechaVencimiento: { lt: hoy } }, { fechaVencimiento: { gt: limite } }] },
      ),
    );
  }
  if (consulta.vencidos !== undefined) {
    condiciones.push(
      segun(
        consulta.vencidos,
        { fechaVencimiento: { lt: hoy } },
        { OR: [{ fechaVencimiento: null }, { fechaVencimiento: { gte: hoy } }] },
      ),
    );
  }
  return { AND: condiciones };
}

function construirOrden({ orden, direccion }: ListarProductosQuery): Prisma.ProductoOrderByWithRelationInput {
  switch (orden) {
    case 'precio':
      return { precioVenta: direccion };
    case 'stock':
      return { stockActual: direccion };
    case 'vencimiento':
      return { fechaVencimiento: { sort: direccion, nulls: 'last' } };
    default:
      return { nombre: direccion };
  }
}

export async function listarProductos(
  consulta: ListarProductosQuery,
  rolId: number,
): Promise<ResultadoPaginado<ProductoPublico>> {
  const efectiva = (await puedeVerInactivos(rolId)) ? consulta : { ...consulta, activo: true };
  const filtro = construirFiltro(efectiva);
  const [total, productos] = await prisma.$transaction([
    prisma.producto.count({ where: filtro }),
    prisma.producto.findMany({
      where: filtro,
      include: CON_CATEGORIA,
      orderBy: [construirOrden(consulta), { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
    }),
  ]);
  return {
    datos: productos.map((producto) => mapearProducto(producto)),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

export async function obtenerProducto(id: number, rolId: number): Promise<ProductoPublico> {
  const producto = await obtenerProductoEntidad(id);
  if (!producto.activo && !(await puedeVerInactivos(rolId))) {
    throw new NotFoundError('El producto solicitado no existe');
  }
  return mapearProducto(producto);
}

function datosEditables(datos: CrearProductoInput | ActualizarProductoInput) {
  return {
    nombre: datos.nombre,
    categoriaId: datos.categoriaId,
    descripcion: datos.descripcion ?? null,
    precioVenta: datos.precioVenta,
    stockMinimo: datos.stockMinimo,
    fechaVencimiento: datos.fechaVencimiento ? diaAFecha(datos.fechaVencimiento) : null,
    activo: datos.activo,
    visiblePublico: datos.visiblePublico,
  };
}

export async function crearProducto(datos: CrearProductoInput): Promise<ProductoPublico> {
  await validarNombreDisponible(datos.nombre);
  exigirCategoriaActiva(await obtenerCategoria(datos.categoriaId), 'Elige una categoría activa.');
  const producto = await prisma.producto.create({
    data: { ...datosEditables(datos), stockActual: datos.stockActual },
    include: CON_CATEGORIA,
  });
  return mapearProducto(producto);
}

export async function actualizarProducto(id: number, datos: ActualizarProductoInput): Promise<ProductoPublico> {
  const actual = await obtenerProductoEntidad(id);
  await validarNombreDisponible(datos.nombre, id);
  const categoria = await obtenerCategoria(datos.categoriaId);
  // Se puede seguir editando un producto en su categoría inactiva, pero no moverlo a una ni reactivarlo ahí.
  if (datos.categoriaId !== actual.categoriaId) {
    exigirCategoriaActiva(categoria, 'Elige una categoría activa.');
  } else if (datos.activo && !actual.activo) {
    exigirCategoriaActiva(categoria, 'Reactívala o cambia la categoría para activar el producto.');
  }
  const producto = await prisma.producto.update({
    where: { id },
    data: { ...datosEditables(datos), stockActual: datos.stockActual },
    include: CON_CATEGORIA,
  });
  return mapearProducto(producto);
}

// Borrado lógico: un producto nunca se elimina físicamente para conservar el historial de ventas.
export async function cambiarEstadoProducto(id: number, activo: boolean): Promise<ProductoPublico> {
  const actual = await obtenerProductoEntidad(id);
  if (activo && !actual.activo) {
    exigirCategoriaActiva(actual.categoria, 'Reactívala o cambia la categoría para activar el producto.');
  }
  const producto = await prisma.producto.update({ where: { id }, data: { activo }, include: CON_CATEGORIA });
  return mapearProducto(producto);
}

// Sube o reemplaza la imagen pública del producto. Devuelve el producto y si hubo reemplazo.
export async function guardarImagenProducto(
  id: number,
  archivo: ImagenRecibida | undefined,
): Promise<{ reemplazada: boolean; producto: ProductoPublico }> {
  const imagen = exigirImagen(archivo, 'producto');
  const actual = await obtenerProductoEntidad(id);
  const nombreArchivo = await escribirImagenCatalogo(`producto-${actual.id}`, imagen);
  const producto = await prisma.producto.update({
    where: { id },
    data: { imagenUrl: nombreArchivo },
    include: CON_CATEGORIA,
  });
  // Con la referencia ya actualizada, se limpia el archivo anterior.
  await eliminarImagenCatalogo(actual.imagenUrl);
  return { reemplazada: actual.imagenUrl !== null, producto: mapearProducto(producto) };
}

export async function eliminarImagenProducto(id: number): Promise<ProductoPublico> {
  const actual = await obtenerProductoEntidad(id);
  if (actual.imagenUrl === null) {
    return mapearProducto(actual);
  }
  const producto = await prisma.producto.update({ where: { id }, data: { imagenUrl: null }, include: CON_CATEGORIA });
  await eliminarImagenCatalogo(actual.imagenUrl);
  return mapearProducto(producto);
}
