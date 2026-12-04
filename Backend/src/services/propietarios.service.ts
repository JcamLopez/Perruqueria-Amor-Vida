import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictoError, NotFoundError } from '../errors/index.js';
import {
  normalizarDocumento,
  type ActualizarPropietarioInput,
  type CrearPropietarioInput,
  type ListarPropietariosQuery,
} from '../schemas/propietarios.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { mapearMascotaResumen, mapearPropietario } from './mapeos.js';

type PropietarioPublico = ReturnType<typeof mapearPropietario>;

async function obtenerPropietarioEntidad(id: number) {
  const propietario = await prisma.propietario.findUnique({ where: { id } });
  if (!propietario) {
    throw new NotFoundError('El propietario solicitado no existe');
  }
  return propietario;
}

// El documento es la llave de seguimiento del cliente: no puede repetirse.
async function validarDocumentoDisponible(documento: string, idActual?: number): Promise<void> {
  const existente = await prisma.propietario.findUnique({ where: { documento }, select: { id: true } });
  if (existente && existente.id !== idActual) {
    throw new ConflictoError(`Ya existe un propietario con el documento ${documento}`, 'DOCUMENTO_DUPLICADO', [
      { campo: 'documento', mensaje: 'Este documento ya está registrado' },
    ]);
  }
}

// Búsqueda por documento (normalizado como se guarda) o por nombre completo.
function construirFiltro(consulta: ListarPropietariosQuery): Prisma.PropietarioWhereInput {
  const filtro: Prisma.PropietarioWhereInput = {};
  if (consulta.activo !== undefined) {
    filtro.activo = consulta.activo;
  }
  if (consulta.q) {
    const condiciones: Prisma.PropietarioWhereInput[] = [{ nombreCompleto: { contains: consulta.q } }];
    const documento = normalizarDocumento(consulta.q);
    if (documento !== '') {
      condiciones.push({ documento: { contains: documento } });
    }
    filtro.OR = condiciones;
  }
  return filtro;
}

export async function listarPropietarios(
  consulta: ListarPropietariosQuery,
): Promise<ResultadoPaginado<PropietarioPublico & { totalMascotasActivas: number }>> {
  const filtro = construirFiltro(consulta);
  const [total, propietarios] = await prisma.$transaction([
    prisma.propietario.count({ where: filtro }),
    prisma.propietario.findMany({
      where: filtro,
      orderBy: [{ nombreCompleto: 'asc' }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
      include: { _count: { select: { mascotas: { where: { activo: true } } } } },
    }),
  ]);

  return {
    datos: propietarios.map((propietario) => ({
      ...mapearPropietario(propietario),
      totalMascotasActivas: propietario._count.mascotas,
    })),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

export async function obtenerPropietario(id: number) {
  const propietario = await prisma.propietario.findUnique({
    where: { id },
    include: { mascotas: { orderBy: [{ activo: 'desc' }, { nombre: 'asc' }] } },
  });
  if (!propietario) {
    throw new NotFoundError('El propietario solicitado no existe');
  }
  return {
    ...mapearPropietario(propietario),
    mascotas: propietario.mascotas.map(mapearMascotaResumen),
  };
}

export async function crearPropietario(datos: CrearPropietarioInput): Promise<PropietarioPublico> {
  await validarDocumentoDisponible(datos.documento);
  const propietario = await prisma.propietario.create({
    data: {
      documento: datos.documento,
      nombreCompleto: datos.nombreCompleto,
      telefono: datos.telefono,
      correo: datos.correo ?? null,
      direccion: datos.direccion,
    },
  });
  return mapearPropietario(propietario);
}

export async function actualizarPropietario(
  id: number,
  datos: ActualizarPropietarioInput,
): Promise<PropietarioPublico> {
  const actual = await obtenerPropietarioEntidad(id);
  if (datos.documento !== undefined && datos.documento !== actual.documento) {
    await validarDocumentoDisponible(datos.documento, id);
  }
  const propietario = await prisma.propietario.update({
    where: { id },
    data: {
      documento: datos.documento,
      nombreCompleto: datos.nombreCompleto,
      telefono: datos.telefono,
      correo: datos.correo,
      direccion: datos.direccion,
    },
  });
  return mapearPropietario(propietario);
}

// Borrado lógico. Al desactivar, sus mascotas activas se desactivan en la misma transacción;
// al reactivar, las mascotas no se reactivan solas (se revisan una por una).
export async function cambiarEstadoPropietario(
  id: number,
  activo: boolean,
): Promise<PropietarioPublico & { mascotasDesactivadas: number }> {
  await obtenerPropietarioEntidad(id);

  if (activo) {
    const propietario = await prisma.propietario.update({ where: { id }, data: { activo: true } });
    return { ...mapearPropietario(propietario), mascotasDesactivadas: 0 };
  }

  const [mascotas, propietario] = await prisma.$transaction([
    prisma.mascota.updateMany({ where: { propietarioId: id, activo: true }, data: { activo: false } }),
    prisma.propietario.update({ where: { id }, data: { activo: false } }),
  ]);
  return { ...mapearPropietario(propietario), mascotasDesactivadas: mascotas.count };
}
