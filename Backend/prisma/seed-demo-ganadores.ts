// Tres publicaciones de ejemplo para el Muro de Ganadores (nombres ficticios).
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CategoriaPeriodoGanador, PrismaClient } from '@prisma/client';
import { CARPETA_IMAGENES_GANADORES } from '../src/config/multer.js';
import { generarNombreImagen } from '../src/utils/archivos.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { ilustracionMascota, type EstiloMascota } from './seed-demo-imagenes.js';

interface GanadorDemo {
  nombreGanador: string;
  nombreMascota: string;
  premio: string;
  categoriaPeriodo: CategoriaPeriodoGanador;
  etiquetaPeriodo: string;
  mensaje: string;
  haceDias: number;
  estilo: EstiloMascota;
}

const GANADORES: GanadorDemo[] = [
  {
    nombreGanador: 'Diana R.',
    nombreMascota: 'Max',
    premio: 'Corte de uñas gratis',
    categoriaPeriodo: 'SEMANAL',
    etiquetaPeriodo: 'Semana 1 de diciembre',
    mensaje: '¡Max completó sus visitas y se llevó su mimo!',
    haceDias: 1,
    estilo: { animal: 'perro', pelaje: [222, 170, 120], detalle: [150, 100, 70], fondoAntes: [190, 182, 176], fondoDespues: [248, 198, 220] },
  },
  {
    nombreGanador: 'Laura M.',
    nombreMascota: 'Lulú',
    premio: 'Shampoo gratis',
    categoriaPeriodo: 'MENSUAL',
    etiquetaPeriodo: 'Noviembre 2026',
    mensaje: 'Gracias por confiarnos a Lulú cada mes.',
    haceDias: 10,
    estilo: { animal: 'perro', pelaje: [240, 214, 180], detalle: [205, 160, 118], fondoAntes: [190, 182, 176], fondoDespues: [205, 184, 232] },
  },
  {
    nombreGanador: 'Carlos P.',
    nombreMascota: 'Nala',
    premio: 'Día de spa completo',
    categoriaPeriodo: 'ANUAL',
    etiquetaPeriodo: '2025',
    mensaje: 'El cliente más consentidor del año. ¡Felicitaciones!',
    haceDias: 340,
    estilo: { animal: 'gato', pelaje: [196, 198, 214], detalle: [240, 170, 190], fondoAntes: [178, 174, 170], fondoDespues: [160, 120, 196] },
  },
];

export async function cargarGanadores(prisma: PrismaClient): Promise<void> {
  await mkdir(CARPETA_IMAGENES_GANADORES, { recursive: true });
  for (const [indice, { haceDias, estilo, ...datos }] of GANADORES.entries()) {
    const fecha = new Date(Date.now() - haceDias * 24 * 60 * 60 * 1000);
    const { id } = await prisma.publicacionGanador.create({
      data: { ...datos, fechaEntrega: diaAFecha(diaDeNegocio(fecha)), autorizacionCliente: true, orden: indice + 1 },
    });
    const imagenRuta = generarNombreImagen(`ganador-${id}`, 'png');
    await writeFile(join(CARPETA_IMAGENES_GANADORES, imagenRuta), ilustracionMascota(estilo, 'despues'));
    await prisma.publicacionGanador.update({ where: { id }, data: { imagenRuta } });
  }
}
