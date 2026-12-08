// Tres solicitudes de cita de ejemplo (pendiente, confirmada y atendida) con nombres ficticios.
import type { PrismaClient } from '@prisma/client';
import { generarCodigoCita } from '../src/utils/citas.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';

const enDias = (dias: number) => diaAFecha(diaDeNegocio(new Date(Date.now() + dias * 86_400_000)));

export async function cargarCitas(prisma: PrismaClient): Promise<void> {
  const servicios = await prisma.servicio.findMany({
    where: { activo: true, visiblePublico: true },
    orderBy: { id: 'asc' },
    take: 2,
  });
  const paquete = await prisma.paquete.findFirst({ where: { activo: true, visiblePublico: true }, orderBy: { id: 'asc' } });
  const gestor = await prisma.usuario.findFirst({ where: { activo: true }, orderBy: { id: 'asc' } });
  const [primero, segundo] = servicios;
  if (!primero) return;

  // Precios de lista: en la demo no se aplica la promoción al estimado.
  const congelar = (lista: typeof servicios) =>
    lista.map((servicio) => ({ servicioId: servicio.id, nombre: servicio.nombre, precio: servicio.precio }));
  const sumar = (lista: typeof servicios) => lista.reduce((suma, servicio) => suma + servicio.precio.toNumber(), 0);
  const elegidos = segundo ? [primero, segundo] : [primero];

  await prisma.cita.create({
    data: {
      codigo: generarCodigoCita(),
      nombreCliente: 'Camila Restrepo',
      telefono: '3104567890',
      nombreMascota: 'Toby',
      especie: 'PERRO',
      tamano: 'MEDIANO',
      observaciones: 'Se pone nervioso con el secador.',
      estimado: sumar(elegidos),
      fechaSolicitada: enDias(1),
      franja: 'MANANA',
      servicios: { create: congelar(elegidos) },
    },
  });

  await prisma.cita.create({
    data: {
      codigo: generarCodigoCita(),
      nombreCliente: 'Andrés Salazar',
      telefono: '3159876543',
      documentoCliente: '1036654321',
      nombreMascota: 'Nala',
      especie: 'GATO',
      tamano: 'PEQUENO',
      ...(paquete
        ? { paqueteId: paquete.id, paqueteNombre: paquete.nombre, estimado: paquete.precio }
        : { estimado: sumar([primero]), servicios: { create: congelar([primero]) } }),
      fechaSolicitada: enDias(2),
      franja: 'TARDE',
      horaConfirmada: '15:30',
      estado: 'CONFIRMADA',
      notasInternas: 'Confirmada por WhatsApp.',
      gestionadoPorId: gestor?.id ?? null,
    },
  });

  await prisma.cita.create({
    data: {
      codigo: generarCodigoCita(),
      nombreCliente: 'Valentina Ochoa',
      telefono: '3001112233',
      nombreMascota: 'Kira',
      especie: 'PERRO',
      tamano: 'GRANDE',
      estimado: sumar([primero]),
      fechaSolicitada: enDias(-2),
      franja: 'MANANA',
      horaConfirmada: '10:00',
      estado: 'ATENDIDA',
      gestionadoPorId: gestor?.id ?? null,
      servicios: { create: congelar([primero]) },
    },
  });
}
