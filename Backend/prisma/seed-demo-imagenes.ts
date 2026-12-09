// Ilustraciones PNG para la demo, generadas sin librerías externas.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { generarNombreImagen } from '../src/utils/archivos.js';

type Color = readonly [number, number, number];
type Punto = readonly [number, number];

const ANCHO = 1200;
const ALTO = 900;

class Lienzo {
  private readonly pixeles = Buffer.alloc(ANCHO * ALTO * 3);

  constructor(fondo: Color) {
    for (let i = 0; i < this.pixeles.length; i += 3) this.pixeles.set(fondo, i);
  }

  private mezclar(x: number, y: number, color: Color, alfa: number): void {
    const i = (y * ANCHO + x) * 3;
    for (let c = 0; c < 3; c += 1) {
      this.pixeles[i + c] = Math.round((this.pixeles[i + c] ?? 0) * (1 - alfa) + (color[c] ?? 0) * alfa);
    }
  }

  // Pinta según la distancia (en px) al borde de la figura, con bordes suavizados.
  private pintar(caja: [number, number, number, number], color: Color, distancia: (x: number, y: number) => number): void {
    const [x0, y0, x1, y1] = caja;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(ALTO, Math.ceil(y1)); y += 1) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(ANCHO, Math.ceil(x1)); x += 1) {
        const alfa = Math.min(1, Math.max(0, 0.5 - distancia(x + 0.5, y + 0.5)));
        if (alfa > 0) this.mezclar(x, y, color, alfa);
      }
    }
  }

  elipse(cx: number, cy: number, rx: number, ry: number, color: Color): void {
    this.pintar([cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], color, (x, y) => {
      return (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
    });
  }

  circulo(cx: number, cy: number, r: number, color: Color): void {
    this.elipse(cx, cy, r, r, color);
  }

  triangulo(a: Punto, b: Punto, c: Punto, color: Color): void {
    const xs = [a[0], b[0], c[0]];
    const ys = [a[1], b[1], c[1]];
    const giro = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    const lado = (p: Punto, q: Punto, x: number, y: number) =>
      (-giro * ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]))) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.pintar([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], color, (x, y) =>
      Math.max(lado(a, b, x, y), lado(b, c, x, y), lado(c, a, x, y)),
    );
  }

  png(): Buffer {
    const filas = Buffer.alloc((ANCHO * 3 + 1) * ALTO);
    for (let y = 0; y < ALTO; y += 1) {
      this.pixeles.copy(filas, y * (ANCHO * 3 + 1) + 1, y * ANCHO * 3, (y + 1) * ANCHO * 3);
    }
    const bloque = (tipo: string, datos: Buffer): Buffer => {
      const contenido = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
      const largo = Buffer.alloc(4);
      largo.writeUInt32BE(datos.length);
      const control = Buffer.alloc(4);
      control.writeUInt32BE(crc32(contenido));
      return Buffer.concat([largo, contenido, control]);
    };
    const cabecera = Buffer.alloc(13);
    cabecera.writeUInt32BE(ANCHO, 0);
    cabecera.writeUInt32BE(ALTO, 4);
    cabecera.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      bloque('IHDR', cabecera),
      bloque('IDAT', deflateSync(filas)),
      bloque('IEND', Buffer.alloc(0)),
    ]);
  }
}

export interface EstiloMascota {
  animal: 'perro' | 'gato';
  pelaje: Color;
  detalle: Color;
  fondoAntes: Color;
  fondoDespues: Color;
}

const BLANCO: Color = [255, 255, 255];
const OSCURO: Color = [45, 34, 48];
const NARIZ: Color = [74, 48, 60];
const ROSA: Color = [233, 70, 138];
const MORADO: Color = [91, 31, 130];

const atenuar = ([r, g, b]: Color): Color => [
  Math.round(r * 0.6 + 45),
  Math.round(g * 0.6 + 40),
  Math.round(b * 0.6 + 35),
];

// "antes": pelo enredado y colores apagados. "después": pelaje limpio, moño y destellos.
export function ilustracionMascota(estilo: EstiloMascota, momento: 'antes' | 'despues'): Buffer {
  const antes = momento === 'antes';
  const lienzo = new Lienzo(antes ? estilo.fondoAntes : estilo.fondoDespues);
  const pelaje = antes ? atenuar(estilo.pelaje) : estilo.pelaje;
  const detalle = antes ? atenuar(estilo.detalle) : estilo.detalle;
  const cx = 600;
  const cy = 480;

  lienzo.elipse(cx, 880, 330, 190, pelaje); // cuerpo

  if (estilo.animal === 'perro') {
    lienzo.elipse(cx - 250, cy + 10, 100, 200, detalle);
    lienzo.elipse(cx + 250, cy + 10, 100, 200, detalle);
  } else {
    lienzo.triangulo([cx - 260, cy - 60], [cx - 230, cy - 330], [cx - 40, cy - 200], pelaje);
    lienzo.triangulo([cx + 260, cy - 60], [cx + 230, cy - 330], [cx + 40, cy - 200], pelaje);
    lienzo.triangulo([cx - 220, cy - 120], [cx - 208, cy - 270], [cx - 95, cy - 195], detalle);
    lienzo.triangulo([cx + 220, cy - 120], [cx + 208, cy - 270], [cx + 95, cy - 195], detalle);
  }

  lienzo.circulo(cx, cy, 250, pelaje); // cabeza

  if (antes) {
    // Mechones desordenados alrededor de la cabeza.
    for (let i = 0; i < 46; i += 1) {
      const angulo = (i / 46) * Math.PI * 2;
      const largo = 40 + ((i * 37) % 55);
      const base = (desfase: number): Punto => [
        cx + Math.cos(angulo + desfase) * 235,
        cy + Math.sin(angulo + desfase) * 235,
      ];
      const punta = angulo + (((i * 13) % 9) - 4) * 0.03;
      lienzo.triangulo(
        base(-0.09),
        [cx + Math.cos(punta) * (250 + largo), cy + Math.sin(punta) * (250 + largo)],
        base(0.09),
        i % 3 === 0 ? detalle : pelaje,
      );
    }
    // Manchas de mugre.
    for (const [x, y, r] of [[-150, -90, 34], [130, 120, 42], [170, -40, 22], [-110, 160, 26]] as const) {
      lienzo.circulo(cx + x, cy + y, r, [121, 100, 80]);
    }
  }

  lienzo.elipse(cx, cy + 95, 135, 100, antes ? [214, 200, 184] : BLANCO); // hocico
  for (const lado of [-1, 1]) {
    lienzo.circulo(cx + lado * 95, cy - 30, 34, OSCURO);
    lienzo.circulo(cx + lado * 95 + 11, cy - 42, 11, BLANCO);
  }
  lienzo.elipse(cx, cy + 55, 44, 30, NARIZ);
  lienzo.elipse(cx, cy + 105, 6, 32, NARIZ);

  if (antes) {
    // Mechón que tapa un ojo.
    lienzo.triangulo([cx - 190, cy - 220], [cx - 70, cy + 10], [cx - 20, cy - 245], pelaje);
  } else {
    lienzo.elipse(cx, cy + 148, 34, 30, [244, 128, 160]); // lengua
    for (const lado of [-1, 1]) lienzo.circulo(cx + lado * 175, cy + 60, 34, [248, 166, 196]);
    // Moño.
    lienzo.triangulo([cx + 140, cy - 215], [cx + 40, cy - 295], [cx + 50, cy - 160], ROSA);
    lienzo.triangulo([cx + 140, cy - 215], [cx + 245, cy - 285], [cx + 232, cy - 148], ROSA);
    lienzo.circulo(cx + 140, cy - 215, 30, MORADO);
    // Pañoleta.
    lienzo.triangulo([cx - 190, cy + 235], [cx + 190, cy + 235], [cx, cy + 390], MORADO);
    // Destellos.
    for (const [x, y, r] of [[180, 200, 46], [1020, 250, 58], [960, 680, 34], [220, 650, 28]] as const) {
      lienzo.triangulo([x - r / 4, y], [x, y - r], [x + r / 4, y], BLANCO);
      lienzo.triangulo([x - r / 4, y], [x, y + r], [x + r / 4, y], BLANCO);
      lienzo.triangulo([x, y - r / 4], [x - r, y], [x, y + r / 4], BLANCO);
      lienzo.triangulo([x, y - r / 4], [x + r, y], [x, y + r / 4], BLANCO);
    }
  }
  return lienzo.png();
}

// ---------------------------------------------------------------------------
// Ilustraciones del catálogo (servicios y productos) y utilidades de la demo
// ---------------------------------------------------------------------------

export type Motivo =
  | 'bano'
  | 'tijeras'
  | 'huella'
  | 'oido'
  | 'color'
  | 'cruz'
  | 'frasco'
  | 'hueso'
  | 'pelota'
  | 'collar'
  | 'pastillas'
  | 'toalla'
  | 'plato';

// Fondos planos suaves (sin degradados).
const FONDOS: readonly Color[] = [
  [243, 234, 250],
  [253, 232, 242],
  [234, 242, 252],
  [253, 241, 229],
  [232, 246, 238],
  [250, 238, 246],
];
const TONOS: readonly Color[] = [MORADO, ROSA, [64, 132, 190], [226, 138, 62], [56, 150, 112], [150, 90, 170]];

const elegir = (lista: readonly Color[], indice: number): Color => lista[indice % lista.length] ?? MORADO;

function rectangulo(lienzo: Lienzo, x: number, y: number, ancho: number, alto: number, color: Color): void {
  lienzo.triangulo([x, y], [x + ancho, y], [x + ancho, y + alto], color);
  lienzo.triangulo([x, y], [x + ancho, y + alto], [x, y + alto], color);
}

// El color cambia con la variante para que cada ítem se distinga.
export function ilustracionObjeto(motivo: Motivo, variante: number): Buffer {
  const fondo = elegir(FONDOS, variante);
  const tono = elegir(TONOS, variante);
  const claro = elegir(FONDOS, variante + 1);
  const lienzo = new Lienzo(fondo);
  lienzo.elipse(600, 790, 330, 40, [225, 214, 232]);

  switch (motivo) {
    case 'bano':
      for (const [x, y, r] of [[430, 300, 80], [560, 240, 105], [720, 300, 90], [820, 190, 45], [350, 190, 35]] as const) {
        lienzo.circulo(x, y, r, tono);
        lienzo.circulo(x, y, r - 12, BLANCO);
      }
      rectangulo(lienzo, 270, 420, 660, 230, tono);
      lienzo.elipse(600, 650, 330, 110, tono);
      rectangulo(lienzo, 240, 400, 720, 45, MORADO);
      break;
    case 'tijeras':
      lienzo.triangulo([540, 450], [900, 160], [640, 500], tono);
      lienzo.triangulo([660, 450], [300, 160], [560, 500], tono);
      for (const x of [440, 760]) {
        lienzo.circulo(x, 640, 125, MORADO);
        lienzo.circulo(x, 640, 70, fondo);
      }
      lienzo.circulo(600, 470, 30, ROSA);
      break;
    case 'huella':
      lienzo.elipse(600, 560, 190, 160, tono);
      for (const [x, y] of [[390, 370], [510, 260], [690, 260], [810, 370]] as const) lienzo.elipse(x, y, 72, 92, tono);
      break;
    case 'oido':
      lienzo.elipse(540, 450, 220, 290, tono);
      lienzo.elipse(555, 470, 135, 200, claro);
      lienzo.elipse(575, 520, 60, 95, tono);
      rectangulo(lienzo, 800, 250, 36, 380, BLANCO);
      lienzo.elipse(818, 240, 48, 66, BLANCO);
      lienzo.elipse(818, 640, 48, 66, BLANCO);
      break;
    case 'color':
      [[430, 470, 0], [620, 400, 1], [800, 520, 2]].forEach(([x = 0, y = 0, i = 0]) => {
        const color = elegir(TONOS, variante + i);
        lienzo.circulo(x, y + 90, 105, color);
        lienzo.triangulo([x - 100, y + 60], [x, y - 140], [x + 100, y + 60], color);
        lienzo.circulo(x - 35, y + 70, 22, BLANCO);
      });
      break;
    case 'cruz':
      lienzo.circulo(600, 450, 300, BLANCO);
      rectangulo(lienzo, 530, 260, 140, 380, tono);
      rectangulo(lienzo, 410, 380, 380, 140, tono);
      break;
    case 'frasco':
      rectangulo(lienzo, 540, 140, 120, 90, MORADO);
      rectangulo(lienzo, 565, 220, 70, 50, MORADO);
      lienzo.elipse(600, 330, 170, 80, tono);
      rectangulo(lienzo, 430, 325, 340, 400, tono);
      lienzo.elipse(600, 725, 170, 50, tono);
      rectangulo(lienzo, 465, 420, 270, 190, BLANCO);
      lienzo.circulo(600, 515, 55, claro);
      break;
    case 'hueso':
      rectangulo(lienzo, 380, 400, 440, 110, tono);
      for (const x of [380, 820]) {
        lienzo.circulo(x, 385, 95, tono);
        lienzo.circulo(x, 525, 95, tono);
      }
      break;
    case 'pelota':
      lienzo.circulo(600, 460, 300, tono);
      lienzo.elipse(600, 460, 300, 85, BLANCO);
      lienzo.elipse(600, 460, 85, 300, claro);
      lienzo.circulo(600, 460, 70, tono);
      break;
    case 'collar':
      lienzo.elipse(600, 430, 340, 230, tono);
      lienzo.elipse(600, 410, 265, 160, fondo);
      lienzo.circulo(600, 700, 78, [240, 190, 70]);
      lienzo.circulo(600, 700, 30, BLANCO);
      break;
    case 'pastillas':
      rectangulo(lienzo, 420, 190, 360, 90, MORADO);
      rectangulo(lienzo, 390, 290, 420, 450, BLANCO);
      rectangulo(lienzo, 390, 400, 420, 200, tono);
      for (const [x, y] of [[880, 690], [950, 620], [300, 700]] as const) lienzo.elipse(x, y, 55, 32, ROSA);
      break;
    case 'toalla':
      rectangulo(lienzo, 330, 250, 540, 480, tono);
      for (const y of [330, 580, 630]) rectangulo(lienzo, 330, y, 540, 26, BLANCO);
      rectangulo(lienzo, 300, 200, 600, 80, MORADO);
      break;
    case 'plato':
      lienzo.elipse(600, 620, 360, 120, tono);
      rectangulo(lienzo, 300, 520, 600, 100, tono);
      lienzo.elipse(600, 520, 330, 105, MORADO);
      lienzo.elipse(600, 525, 270, 78, [205, 160, 118]);
      for (const [x, y] of [[510, 500], [600, 485], [690, 505], [560, 535], [650, 540]] as const) {
        lienzo.circulo(x, y, 34, [150, 100, 70]);
      }
      break;
  }
  return lienzo.png();
}

const PELAJES: ReadonlyArray<readonly [Color, Color]> = [
  [[222, 170, 120], [150, 100, 70]],
  [[240, 214, 180], [205, 160, 118]],
  [[196, 198, 214], [240, 170, 190]],
  [[130, 100, 90], [90, 66, 60]],
  [[245, 240, 235], [214, 190, 170]],
  [[90, 82, 92], [60, 52, 64]],
  [[232, 160, 82], [190, 118, 55]],
];

export function estiloMascota(animal: 'perro' | 'gato', variante: number): EstiloMascota {
  const [pelaje, detalle] = PELAJES[variante % PELAJES.length] ?? [BLANCO, OSCURO];
  return { animal, pelaje, detalle, fondoAntes: [190, 182, 176], fondoDespues: elegir(FONDOS, variante + 1) };
}

// Escribe la ilustración con el mismo formato de nombre que usa el servidor y devuelve el nombre.
export async function guardarImagenDemo(carpeta: string, prefijo: string, contenido: Buffer): Promise<string> {
  await mkdir(carpeta, { recursive: true });
  const nombre = generarNombreImagen(prefijo, 'png');
  await writeFile(join(carpeta, nombre), contenido);
  return nombre;
}
