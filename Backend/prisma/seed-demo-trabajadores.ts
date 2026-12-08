// Dos trabajadores de ejemplo (nombres y documentos ficticios) con su horario semanal.
import type { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/hash.js';

const ROL = 'Recepcionista / Peluquero';

interface TrabajadorDemo {
  nombreCompleto: string;
  correo: string;
  documento: string;
  telefono: string;
  nombrePublico: string;
  especialidad: string;
  descripcion: string;
  // [día (1 = lunes), entrada, salida, almuerzo desde, almuerzo hasta]
  horario: Array<[number, string, string, string | null, string | null]>;
}

export const TRABAJADORES_DEMO: TrabajadorDemo[] = [
  {
    nombreCompleto: 'Camila Restrepo Ochoa',
    correo: 'camila.estilista@demo.com',
    documento: '1036600001',
    telefono: '3105550101',
    nombrePublico: 'Camila',
    especialidad: 'Estilista canina · Razas pequeñas y gatos',
    descripcion: 'Paciencia infinita con peludos nerviosos y cortes de raza a la medida.',
    horario: [
      ...[1, 2, 3, 4, 5].map((dia): [number, string, string, string, string] => [dia, '08:00', '17:00', '12:00', '13:00']),
      [6, '08:00', '13:00', null, null],
    ],
  },
  {
    nombreCompleto: 'Mateo Zapata Ríos',
    correo: 'mateo.groomer@demo.com',
    documento: '1036600002',
    telefono: '3105550102',
    nombrePublico: 'Mateo',
    especialidad: 'Groomer · Razas medianas y grandes',
    descripcion: 'Baños medicados, deslanado y spa para perros grandes.',
    horario: [2, 3, 4, 5, 6].map((dia): [number, string, string, string, string] => [dia, '09:00', '18:00', '13:00', '14:00']),
  },
];

// passwordDe: contraseña de cada trabajador (la demo usa una conocida; la carga en desarrollo, una aleatoria).
export async function cargarTrabajadores(prisma: PrismaClient, passwordDe: (correo: string) => string): Promise<void> {
  const rol = await prisma.rol.findUniqueOrThrow({ where: { nombre: ROL } });
  for (const trabajador of TRABAJADORES_DEMO) {
    await prisma.perfilTrabajador.create({
      data: {
        documento: trabajador.documento,
        telefono: trabajador.telefono,
        nombrePublico: trabajador.nombrePublico,
        especialidad: trabajador.especialidad,
        descripcion: trabajador.descripcion,
        usuario: {
          create: {
            nombreCompleto: trabajador.nombreCompleto,
            correo: trabajador.correo,
            passwordHash: await hashPassword(passwordDe(trabajador.correo)),
            rolId: rol.id,
          },
        },
        horarios: {
          create: trabajador.horario.map(([diaSemana, horaInicio, horaFin, almuerzoInicio, almuerzoFin]) => ({
            diaSemana,
            horaInicio,
            horaFin,
            almuerzoInicio,
            almuerzoFin,
          })),
        },
      },
    });
  }
}
