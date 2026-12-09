// Contenido público de la demo: galería, adopción y noticias, todo con imagen.
import type { PrismaClient, SexoAnimal, TamanoMascota } from '@prisma/client';
import { CARPETA_IMAGENES_ADOPCION, CARPETA_IMAGENES_GALERIA, CARPETA_IMAGENES_NOTICIAS } from '../src/config/multer.js';
import { diaAFecha, diaDeNegocio } from '../src/utils/promociones.js';
import { generarSlug } from '../src/utils/slug.js';
import { estiloMascota, guardarImagenDemo, ilustracionMascota, ilustracionObjeto, type Motivo } from './seed-demo-imagenes.js';

type Animal = 'perro' | 'gato';

async function cargarGaleria(prisma: PrismaClient): Promise<void> {
  let orden = 0;
  const foto = (prefijo: string, animal: Animal, variante: number, momento: 'antes' | 'despues') =>
    guardarImagenDemo(CARPETA_IMAGENES_GALERIA, prefijo, ilustracionMascota(estiloMascota(animal, variante), momento));

  const transformaciones: Array<[string, string, Animal, number]> = [
    ['Lulú, de enredada a consentida', 'Baño, desenredado y corte con moño.', 'perro', 1],
    ['Nala estrena look', 'Cepillado profundo para decirle adiós a los nudos.', 'gato', 2],
    ['Max volvió a brillar', 'Deslanado y baño para un pelaje liviano.', 'perro', 0],
  ];
  for (const [titulo, descripcion, animal, variante] of transformaciones) {
    orden += 1;
    await prisma.publicacionGaleria.create({
      data: {
        tipo: 'ANTES_DESPUES',
        titulo,
        descripcion,
        orden,
        imagenAntesRuta: await foto(`galeria-${orden}-antes`, animal, variante, 'antes'),
        imagenDespuesRuta: await foto(`galeria-${orden}-despues`, animal, variante, 'despues'),
      },
    });
  }

  // Videos de ejemplo (cortos libres de Blender y un Reel ficticio): reemplazar por los del negocio.
  const videos: Array<[string, string, string, Animal, number]> = [
    ['Así es un día de spa', 'Video de ejemplo en YouTube.', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'perro', 3],
    ['Secado con paciencia', 'Video de ejemplo en YouTube Shorts.', 'https://www.youtube.com/shorts/eRsGyueVLvQ', 'gato', 4],
    ['Antes y después en un Reel', 'Enlace de prueba a Instagram.', 'https://www.instagram.com/reel/DemoAmorVida1/', 'perro', 6],
  ];
  for (const [titulo, descripcion, videoUrl, animal, variante] of videos) {
    orden += 1;
    await prisma.publicacionGaleria.create({
      data: {
        tipo: 'VIDEO',
        titulo,
        descripcion,
        videoUrl,
        orden,
        miniaturaRuta: await foto(`galeria-${orden}-miniatura`, animal, variante, 'despues'),
      },
    });
  }
}

// [nombre, animal, tamaño, sexo, edad, raza, descripción, fotos]
const ADOPCION: Array<[string, Animal, TamanoMascota, SexoAnimal, string, string, string, number]> = [
  ['Canela', 'perro', 'MEDIANO', 'HEMBRA', '2 años', 'Criolla', 'Dulce y tranquila. Se lleva muy bien con niños.', 3],
  ['Pecas', 'gato', 'PEQUENO', 'MACHO', '8 meses', 'Criollo', 'Juguetón y curioso, ya usa arenero.', 2],
  ['Bruno', 'perro', 'GRANDE', 'MACHO', '4 años', 'Mestizo de labrador', 'Noble y obediente. Necesita espacio para correr.', 3],
  ['Mora', 'gato', 'PEQUENO', 'HEMBRA', '1 año', 'Criolla', 'Cariñosa y silenciosa, ideal para apartamento.', 2],
  ['Chispa', 'perro', 'PEQUENO', 'HEMBRA', '5 meses', 'Criolla', 'Cachorra con mucha energía. Está aprendiendo a pasear.', 3],
  ['Simón', 'perro', 'MEDIANO', 'MACHO', '3 años', 'Criollo', 'Ya encontró un hogar que lo adora.', 2],
];

async function cargarAdopcion(prisma: PrismaClient): Promise<void> {
  for (const [indice, [nombre, animal, tamano, sexo, edadAproximada, raza, descripcion, cantidad]] of ADOPCION.entries()) {
    const fotos: Array<{ ruta: string; orden: number }> = [];
    for (let i = 0; i < cantidad; i += 1) {
      // Fondos distintos por foto para notar el cambio en el visor.
      const estilo = estiloMascota(animal, indice);
      const fondo = estiloMascota(animal, indice + i * 2).fondoDespues;
      const ruta = await guardarImagenDemo(
        CARPETA_IMAGENES_ADOPCION,
        `adopcion-${indice + 1}-${i + 1}`,
        ilustracionMascota({ ...estilo, fondoDespues: fondo }, 'despues'),
      );
      fotos.push({ ruta, orden: i + 1 });
    }
    await prisma.animalAdopcion.create({
      data: {
        nombre,
        especie: animal === 'perro' ? 'PERRO' : 'GATO',
        tamano,
        sexo,
        edadAproximada,
        raza,
        descripcion,
        vacunado: true,
        esterilizado: indice % 3 !== 1,
        estado: indice === ADOPCION.length - 1 ? 'ADOPTADO' : 'DISPONIBLE',
        orden: indice + 1,
        fotos: { create: fotos },
      },
    });
  }
}

interface NoticiaDemo {
  titulo: string;
  resumen: string;
  motivo: Motivo;
  haceDias: number;
  // Nombre exacto de un ítem del catálogo.
  servicio?: string;
  paquete?: string;
  producto?: string;
  fotos?: number;
  videoUrl?: string;
}

const NOTICIAS: NoticiaDemo[] = [
  { titulo: 'Cómo preparar a tu perro para su primer baño', resumen: 'Pequeños pasos para que la primera visita sea tranquila.', motivo: 'bano', haceDias: 0, servicio: 'Baño', fotos: 3 },
  { titulo: 'Cada cuánto cortar las uñas', resumen: 'Señales para saber que ya es momento de recortarlas.', motivo: 'huella', haceDias: 4, servicio: 'Corte de uñas', videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
  { titulo: 'Día de spa: qué incluye', resumen: 'Te contamos paso a paso lo que vive tu mascota.', motivo: 'tijeras', haceDias: 9, paquete: 'Día de Spa Completo', fotos: 3 },
  { titulo: 'Shampoo correcto para piel sensible', resumen: 'Qué revisar en la etiqueta antes de comprar.', motivo: 'frasco', haceDias: 16, producto: 'Shampoo hipoalergénico 500 ml' },
  { titulo: 'Cuidado de oídos en razas de orejas largas', resumen: 'Prevenir es más fácil que tratar una infección.', motivo: 'oido', haceDias: 24, servicio: 'Limpieza de oídos', fotos: 2 },
  { titulo: 'Gatos y baño: mitos y verdades', resumen: 'Sí se pueden bañar, con calma y el método adecuado.', motivo: 'bano', haceDias: 33, videoUrl: 'https://www.youtube.com/shorts/eRsGyueVLvQ' },
  { titulo: 'Juguetes que cuidan los dientes', resumen: 'Morder también es una forma de limpiar.', motivo: 'hueso', haceDias: 45, producto: 'Mordedor en forma de hueso', fotos: 2 },
  { titulo: 'Combo para cachorros: cuándo empezar', resumen: 'La mejor edad para acostumbrarlos a la peluquería.', motivo: 'huella', haceDias: 60, paquete: 'Combo Cachorro Consentido' },
  { titulo: 'Calendario de desparasitación', resumen: 'Una guía sencilla para no olvidar ninguna toma.', motivo: 'pastillas', haceDias: 80, producto: 'Desparasitante oral 10 kg' },
  { titulo: 'Color temporal seguro para mascotas', resumen: 'Solo con productos hechos para su piel.', motivo: 'color', haceDias: 110, servicio: 'Tintura / Colorimetría' },
  { titulo: 'Paseos en días de calor', resumen: 'Horas, agua y sombra: lo básico para cuidarlos.', motivo: 'pelota', haceDias: 150 },
];

async function cargarNoticias(prisma: PrismaClient): Promise<void> {
  for (const [indice, noticia] of NOTICIAS.entries()) {
    const { titulo, resumen, motivo, haceDias, fotos = 0, videoUrl } = noticia;
    const servicio = noticia.servicio ? await prisma.servicio.findFirstOrThrow({ where: { nombre: noticia.servicio } }) : null;
    const paquete = noticia.paquete ? await prisma.paquete.findFirstOrThrow({ where: { nombre: noticia.paquete } }) : null;
    const producto = noticia.producto ? await prisma.producto.findFirstOrThrow({ where: { nombre: noticia.producto } }) : null;

    const imagenes: Array<{ ruta: string; orden: number }> = [];
    for (let i = 0; i < fotos; i += 1) {
      const ruta = await guardarImagenDemo(
        CARPETA_IMAGENES_NOTICIAS,
        `noticia-${indice + 1}-foto-${i + 1}`,
        ilustracionMascota(estiloMascota(i % 2 === 0 ? 'perro' : 'gato', indice + i), 'despues'),
      );
      imagenes.push({ ruta, orden: i + 1 });
    }

    await prisma.noticia.create({
      data: {
        titulo,
        slug: generarSlug(titulo),
        resumen,
        contenido: [
          `${resumen} En Perruquería Amor & Vida lo vemos todos los días y queremos ayudarte a hacerlo bien en casa.`,
          'Empieza con calma: deja que tu mascota huela y reconozca cada elemento. Premia los avances, por pequeños que sean, y evita forzarla.',
          'Si notas enrojecimiento, mal olor o mucha incomodidad, consulta con tu veterinario. Y si prefieres que lo hagamos nosotros, escríbenos.',
        ].join('\n\n'),
        imagenRuta: await guardarImagenDemo(CARPETA_IMAGENES_NOTICIAS, `noticia-${indice + 1}`, ilustracionObjeto(motivo, indice)),
        videoUrl: videoUrl ?? null,
        servicioId: servicio?.id ?? null,
        paqueteId: paquete?.id ?? null,
        productoId: producto?.id ?? null,
        fechaPublicacion: diaAFecha(diaDeNegocio(new Date(Date.now() - haceDias * 86_400_000))),
        orden: indice + 1,
        imagenes: { create: imagenes },
      },
    });
  }
}

export async function cargarContenido(prisma: PrismaClient): Promise<void> {
  await cargarGaleria(prisma);
  await cargarAdopcion(prisma);
  await cargarNoticias(prisma);
}
