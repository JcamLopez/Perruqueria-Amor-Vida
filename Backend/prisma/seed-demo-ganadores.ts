// Seis publicaciones de ejemplo para el Muro de Ganadores (nombres ficticios).
import type { CategoriaPeriodoGanador, PrismaClient } from '@prisma/client';
import { CARPETA_IMAGENES_GANADORES } from '../src/config/multer.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { estiloMascota, guardarImagenDemo, ilustracionMascota } from './seed-demo-imagenes.js';

// [ganador, mascota, animal, premio, categoría, etiqueta, mensaje, hace días]
const GANADORES: Array<[string, string, 'perro' | 'gato', string, CategoriaPeriodoGanador, string, string, number]> = [
  ['Diana S.', 'Rocky', 'perro', 'Corte de uñas gratis', 'SEMANAL', 'Esta semana', '¡Rocky completó sus visitas y se llevó su mimo!', 1],
  ['Paola G.', 'Mía', 'gato', 'Limpieza de oídos gratis', 'SEMANAL', 'Semana pasada', 'Mía se portó como una reina.', 8],
  ['Laura M.', 'Lulú', 'perro', 'Shampoo gratis', 'MENSUAL', 'Mes pasado', 'Gracias por confiarnos a Lulú cada mes.', 12],
  ['Julián H.', 'Toby', 'perro', 'Baño gratis', 'MENSUAL', 'Hace dos meses', 'Toby estrenó look y premio.', 45],
  ['Carlos A.', 'Max', 'perro', 'Día de spa completo', 'ANUAL', 'Cliente del año', 'El cliente más consentidor del año. ¡Felicitaciones!', 20],
  ['Marcela L.', 'Coco', 'gato', 'Kit de consentidos', 'ANUAL', 'Fidelidad del año', 'Un año entero de cariño y cuidado.', 30],
];

export async function cargarGanadores(prisma: PrismaClient): Promise<void> {
  for (const [indice, [nombreGanador, nombreMascota, animal, premio, categoriaPeriodo, etiquetaPeriodo, mensaje, haceDias]] of GANADORES.entries()) {
    const imagenRuta = await guardarImagenDemo(
      CARPETA_IMAGENES_GANADORES,
      `ganador-${indice + 1}`,
      ilustracionMascota(estiloMascota(animal, indice), 'despues'),
    );
    await prisma.publicacionGanador.create({
      data: {
        nombreGanador,
        nombreMascota,
        premio,
        categoriaPeriodo,
        etiquetaPeriodo,
        mensaje,
        imagenRuta,
        fechaEntrega: diaAFecha(diaDeNegocio(new Date(Date.now() - haceDias * 86_400_000))),
        autorizacionCliente: true,
        orden: indice + 1,
      },
    });
  }
}
