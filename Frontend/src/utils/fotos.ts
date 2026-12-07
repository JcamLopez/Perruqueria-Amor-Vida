import { formatearTamano } from './archivos';

// Fotos privadas (perfil de la mascota y foto de cada visita).
export const TAMANO_MAXIMO_FOTO = 5 * 1024 * 1024; // 5 MB, igual que el Backend

const EXTENSIONES_FOTO = ['.jpg', '.jpeg', '.png', '.webp'] as const;
const MIMES_FOTO = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;

export const ACEPTAR_FOTO = [...EXTENSIONES_FOTO, ...MIMES_FOTO].join(',');

// Lado mayor con el que se guardan las fotos tomadas con el celular.
const LADO_MAXIMO = 1600;
// Por debajo de este peso y medida se envía el archivo original, sin volver a comprimirlo.
const PESO_SIN_COMPRIMIR = 1024 * 1024;
const CALIDAD_JPEG = 0.85;

export function esTipoFotoPermitido(archivo: File): boolean {
  const nombre = archivo.name.toLowerCase();
  const extensionValida = EXTENSIONES_FOTO.some((extension) => nombre.endsWith(extension));
  // Algunos navegadores móviles no informan el tipo MIME: en ese caso basta la extensión.
  const mimeValido = archivo.type === '' || (MIMES_FOTO as readonly string[]).includes(archivo.type);
  return extensionValida && mimeValido;
}

// Validación previa en el cliente; el Backend vuelve a validar el contenido real de la imagen.
export function validarFoto(archivo: File): string | null {
  if (!esTipoFotoPermitido(archivo)) {
    return 'Solo se aceptan imágenes JPG, JPEG, PNG o WEBP';
  }
  if (archivo.size === 0) {
    return 'La imagen está vacía';
  }
  if (archivo.size > TAMANO_MAXIMO_FOTO) {
    return `La imagen pesa ${formatearTamano(archivo.size)}; el máximo es 5 MB`;
  }
  return null;
}

function aBlob(lienzo: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolver) => lienzo.toBlob(resolver, 'image/jpeg', CALIDAD_JPEG));
}

// Reduce la foto a un máximo de 1600 px por lado y la vuelve a codificar como JPEG.
// Si el navegador no puede decodificarla, devuelve el archivo original (el servidor decidirá).
export async function comprimirFoto(archivo: File): Promise<File> {
  if (!esTipoFotoPermitido(archivo)) return archivo;

  let imagen: ImageBitmap;
  try {
    // createImageBitmap respeta la orientación EXIF de las fotos del celular.
    imagen = await createImageBitmap(archivo);
  } catch {
    return archivo;
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  if (escala === 1 && archivo.size <= PESO_SIN_COMPRIMIR) {
    imagen.close();
    return archivo;
  }

  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const contexto = lienzo.getContext('2d');
  if (!contexto) {
    imagen.close();
    return archivo;
  }
  // Fondo blanco: JPEG no admite transparencia (PNG o WEBP con zonas transparentes).
  contexto.fillStyle = 'white';
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();

  const blob = await aBlob(lienzo);
  if (!blob || blob.size >= archivo.size) return archivo;
  const nombre = archivo.name.replace(/\.[^.]+$/, '') || 'foto';
  return new File([blob], `${nombre}.jpg`, { type: 'image/jpeg' });
}
