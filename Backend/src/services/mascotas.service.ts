import type { Prisma, TemperamentoMascota } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { NotFoundError, ReglaNegocioError, ValidationError } from '../errors/index.js';
import type {
  ActualizarMascotaInput,
  CrearMascotaInput,
  ListarMascotasQuery,
} from '../schemas/mascotas.schema.js';
import { normalizarDocumento } from '../schemas/propietarios.schema.js';
import type { ResultadoPaginado } from '../types/paginacion.types.js';
import { mapearMascota } from './mapeos.js';

type MascotaPublica = ReturnType<typeof mapearMascota>;

const incluirPropietario = {
  propietario: {
    select: { id: true, documento: true, nombreCompleto: true, telefono: true, activo: true },
  },
} as const;

// es_bravo se deriva siempre del temperamento para que ambos campos nunca se contradigan.
function esTemperamentoBravo(temperamento: TemperamentoMascota): boolean {
  return temperamento === 'BRAVO';
}

// Solo se pueden asignar mascotas a propietarios existentes y activos.
async function validarPropietarioAsignable(propietarioId: number): Promise<void> {
  const propietario = await prisma.propietario.findUnique({
    where: { id: propietarioId },
    select: { activo: true },
  });
  if (!propietario) {
    throw new ValidationError('Los datos enviados no son válidos', [
      { campo: 'propietarioId', mensaje: 'El propietario seleccionado no existe' },
    ]);
  }
  if (!propietario.activo) {
    throw new ValidationError('Los datos enviados no son válidos', [
      { campo: 'propietarioId', mensaje: 'El propietario seleccionado está desactivado' },
    ]);
  }
}

export async function obtenerMascotaEntidad(id: number) {
  const mascota = await prisma.mascota.findUnique({ where: { id }, include: incluirPropietario });
  if (!mascota) {
    throw new NotFoundError('La mascota solicitada no existe');
  }
  return mascota;
}

// Búsqueda por nombre de la mascota o por documento / nombre del propietario.
function construirFiltro(consulta: ListarMascotasQuery): Prisma.MascotaWhereInput {
  const filtro: Prisma.MascotaWhereInput = {};
  if (consulta.activo !== undefined) {
    filtro.activo = consulta.activo;
  }
  if (consulta.esBravo !== undefined) {
    filtro.esBravo = consulta.esBravo;
  }
  if (consulta.especie !== undefined) {
    filtro.especie = consulta.especie;
  }
  if (consulta.propietarioId !== undefined) {
    filtro.propietarioId = consulta.propietarioId;
  }
  if (consulta.q) {
    const condiciones: Prisma.MascotaWhereInput[] = [
      { nombre: { contains: consulta.q } },
      { propietario: { nombreCompleto: { contains: consulta.q } } },
    ];
    const documento = normalizarDocumento(consulta.q);
    if (documento !== '') {
      condiciones.push({ propietario: { documento: { contains: documento } } });
    }
    filtro.OR = condiciones;
  }
  return filtro;
}

export async function listarMascotas(consulta: ListarMascotasQuery): Promise<ResultadoPaginado<MascotaPublica>> {
  const filtro = construirFiltro(consulta);
  const [total, mascotas] = await prisma.$transaction([
    prisma.mascota.count({ where: filtro }),
    prisma.mascota.findMany({
      where: filtro,
      orderBy: [{ nombre: 'asc' }, { id: 'asc' }],
      skip: (consulta.pagina - 1) * consulta.porPagina,
      take: consulta.porPagina,
      include: incluirPropietario,
    }),
  ]);

  return {
    datos: mascotas.map(mapearMascota),
    total,
    pagina: consulta.pagina,
    porPagina: consulta.porPagina,
  };
}

export async function obtenerMascota(id: number): Promise<MascotaPublica> {
  return mapearMascota(await obtenerMascotaEntidad(id));
}

export async function crearMascota(datos: CrearMascotaInput): Promise<MascotaPublica> {
  await validarPropietarioAsignable(datos.propietarioId);
  const temperamento = datos.temperamento ?? 'DOCIL';
  const mascota = await prisma.mascota.create({
    data: {
      propietarioId: datos.propietarioId,
      nombre: datos.nombre,
      especie: datos.especie,
      raza: datos.raza ?? null,
      fechaNacimiento: datos.fechaNacimiento ?? null,
      edadManual: datos.edadManual ?? null,
      temperamento,
      esBravo: esTemperamentoBravo(temperamento),
      descripcion: datos.descripcion ?? null,
    },
    include: incluirPropietario,
  });
  return mapearMascota(mascota);
}

export async function actualizarMascota(id: number, datos: ActualizarMascotaInput): Promise<MascotaPublica> {
  const actual = await obtenerMascotaEntidad(id);
  if (datos.propietarioId !== undefined && datos.propietarioId !== actual.propietarioId) {
    await validarPropietarioAsignable(datos.propietarioId);
  }

  const cambios: Prisma.MascotaUncheckedUpdateInput = {
    propietarioId: datos.propietarioId,
    nombre: datos.nombre,
    especie: datos.especie,
    raza: datos.raza,
    fechaNacimiento: datos.fechaNacimiento,
    edadManual: datos.edadManual,
    descripcion: datos.descripcion,
  };

  // Registrar la edad de una forma reemplaza la otra.
  if (datos.fechaNacimiento) {
    cambios.edadManual = null;
  }
  if (datos.edadManual) {
    cambios.fechaNacimiento = null;
  }

  if (datos.temperamento !== undefined) {
    cambios.temperamento = datos.temperamento;
    cambios.esBravo = esTemperamentoBravo(datos.temperamento);
  }

  const mascota = await prisma.mascota.update({ where: { id }, data: cambios, include: incluirPropietario });
  return mapearMascota(mascota);
}

// Borrado lógico. Una mascota solo se reactiva si su propietario sigue activo.
export async function cambiarEstadoMascota(id: number, activo: boolean): Promise<MascotaPublica> {
  const actual = await obtenerMascotaEntidad(id);
  if (activo && !actual.propietario.activo) {
    throw new ReglaNegocioError(
      'No puedes reactivar una mascota cuyo propietario está desactivado. Reactiva primero al propietario',
    );
  }
  const mascota = await prisma.mascota.update({ where: { id }, data: { activo }, include: incluirPropietario });
  return mapearMascota(mascota);
}
