// 25 solicitudes de cita de ejemplo con nombres ficticios.
import type { EstadoCita, PrismaClient, TamanoMascota } from '@prisma/client';
import { generarCodigoCita } from '../src/utils/citas.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';

const CLIENTES = [
  'Valentina Ochoa', 'Andrés Salazar', 'Camila Duque', 'Santiago Mejía', 'Daniela Ríos', 'Mateo Cardona',
  'Sofía Arbeláez', 'Juan Esteban Toro', 'Isabella Muñoz', 'Samuel Henao', 'Mariana Posada', 'Nicolás Uribe', 'Luciana Vélez',
];
const MASCOTAS = ['Kira', 'Bruno', 'Milo', 'Frida', 'Zeus', 'Canela', 'Olivia', 'Thor', 'Pancho', 'Luna', 'Simba'];
const TAMANOS: TamanoMascota[] = ['PEQUENO', 'MEDIANO', 'GRANDE'];

// [estado, cantidad, días respecto a hoy del primero, paso entre una y otra]
const GRUPOS: Array<[EstadoCita, number, number, number]> = [
  ['PENDIENTE', 8, 1, 1],
  ['CONFIRMADA', 7, 0, 1],
  ['ATENDIDA', 6, -2, -9],
  ['CANCELADA', 4, -5, -17],
];

// El domingo no hay agenda: se corre al lunes (o al sábado si es pasado).
function fechaHabil(dias: number): Date {
  const fecha = diaAFecha(diaDeNegocio(new Date(Date.now() + dias * 86_400_000)));
  if (fecha.getUTCDay() === 0) fecha.setUTCDate(fecha.getUTCDate() + (dias < 0 ? -1 : 1));
  return fecha;
}

export async function cargarCitas(prisma: PrismaClient): Promise<void> {
  const servicios = await prisma.servicio.findMany({ orderBy: { id: 'asc' } });
  const paquetes = await prisma.paquete.findMany({ orderBy: { id: 'asc' } });
  const trabajadores = await prisma.perfilTrabajador.findMany({ include: { horarios: true }, orderBy: { id: 'asc' } });
  const gestor = await prisma.usuario.findFirstOrThrow({ where: { rol: { esSistema: true } } });

  let n = 0;
  for (const [estado, cantidad, inicio, paso] of GRUPOS) {
    for (let i = 0; i < cantidad; i += 1, n += 1) {
      const fechaSolicitada = fechaHabil(inicio + i * paso);
      const dia = fechaSolicitada.getUTCDay();
      const disponibles = trabajadores.filter((t) => t.horarios.some((h) => h.diaSemana === dia));
      const paquete = n % 4 === 3 ? paquetes[n % paquetes.length] : undefined;
      const servicio = servicios[n % servicios.length];
      if (!servicio) throw new Error('No hay servicios para las citas');
      const gestionada = estado !== 'PENDIENTE';
      await prisma.cita.create({
        data: {
          codigo: generarCodigoCita(),
          nombreCliente: CLIENTES[n % CLIENTES.length] ?? 'Cliente',
          telefono: `31055${String(52000 + n)}`,
          nombreMascota: MASCOTAS[n % MASCOTAS.length] ?? 'Mascota',
          especie: n % 3 === 0 ? 'GATO' : 'PERRO',
          tamano: TAMANOS[n % 3] ?? 'MEDIANO',
          observaciones: n % 5 === 0 ? 'Se pone nervioso con el secador.' : null,
          fechaSolicitada,
          // Columna obligatoria que ya no se muestra.
          franja: 'MANANA',
          estado,
          horaConfirmada: estado === 'CONFIRMADA' || estado === 'ATENDIDA' ? `${String(9 + (i % 7)).padStart(2, '0')}:00` : null,
          trabajadorId: disponibles[n % Math.max(1, disponibles.length)]?.id ?? null,
          gestionadoPorId: gestionada ? gestor.id : null,
          notasInternas: estado === 'CANCELADA' ? 'El cliente reprogramará.' : null,
          ...(paquete
            ? { paqueteId: paquete.id, paqueteNombre: paquete.nombre, estimado: paquete.precio }
            : {
                estimado: servicio.precio,
                servicios: { create: [{ servicioId: servicio.id, nombre: servicio.nombre, precio: servicio.precio }] },
              }),
        },
      });
    }
  }
}
