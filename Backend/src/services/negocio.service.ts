import { prisma } from '../config/prisma.js';
import type { ActualizarNegocioInput } from '../schemas/negocio.schema.js';
import { mapearNegocio } from './mapeos.js';

const NOMBRE_POR_DEFECTO = 'Perruquería Amor y Vida';

// La configuración es un registro único.
function buscarRegistro() {
  return prisma.configuracionNegocio.findFirst({ orderBy: { id: 'asc' } });
}

export async function obtenerNegocio() {
  const registro = await buscarRegistro();
  return mapearNegocio(registro, NOMBRE_POR_DEFECTO);
}

export async function actualizarNegocio(datos: ActualizarNegocioInput) {
  const existente = await buscarRegistro();
  const guardado = existente
    ? await prisma.configuracionNegocio.update({ where: { id: existente.id }, data: datos })
    : await prisma.configuracionNegocio.create({ data: datos });
  return mapearNegocio(guardado, NOMBRE_POR_DEFECTO);
}
