import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { diaSemanaDe } from '../utils/agenda.js';
import { diaAFecha, diaDeNegocio } from '../utils/promociones.js';

// Trabajador que aparece en la agenda pública y al que se le pueden asignar citas.
export const TRABAJADOR_AGENDABLE = {
  atiendeCitas: true,
  usuario: { activo: true },
} satisfies Prisma.PerfilTrabajadorWhereInput;

// Hay equipo en la agenda si al menos un trabajador agendable tiene algún día de trabajo.
export async function hayEquipoEnAgenda(): Promise<boolean> {
  const total = await prisma.perfilTrabajador.count({ where: { ...TRABAJADOR_AGENDABLE, horarios: { some: {} } } });
  return total > 0;
}

// Quien atiende la solicitud: el elegido si trabaja ese día; sin elección, quien trabaje ese día
// y tenga menos citas pendientes o confirmadas en esa fecha. null = nadie atiende. No hay topes.
// Para hoy se excluye a quien cerró su día.
export async function elegirTrabajador(dia: string, trabajadorId: number | null): Promise<number | null> {
  const perfiles = await prisma.perfilTrabajador.findMany({
    where: {
      ...TRABAJADOR_AGENDABLE,
      ...(trabajadorId !== null ? { id: trabajadorId } : {}),
      horarios: { some: { diaSemana: diaSemanaDe(dia) } },
      ...(dia === diaDeNegocio() ? { OR: [{ fechaCerrada: null }, { fechaCerrada: { not: diaAFecha(dia) } }] } : {}),
    },
    select: {
      id: true,
      _count: {
        select: { citas: { where: { fechaSolicitada: diaAFecha(dia), estado: { in: ['PENDIENTE', 'CONFIRMADA'] } } } },
      },
    },
  });
  const [elegido] = perfiles.sort((a, b) => a._count.citas - b._count.citas || a.id - b.id);
  return elegido?.id ?? null;
}
