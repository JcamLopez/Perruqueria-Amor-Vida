export const TAMANO_MAXIMO_CONSENTIMIENTO = 5 * 1024 * 1024; // 5 MB, igual que el Backend

const EXTENSIONES_PERMITIDAS = ['.pdf', '.jpg', '.jpeg', '.png'] as const;
const MIMES_PERMITIDOS = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'] as const;

// Valor para el atributo accept del input de archivo.
export const ACEPTAR_CONSENTIMIENTO = [...EXTENSIONES_PERMITIDAS, ...MIMES_PERMITIDOS].join(',');

const formatoMegas = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

export function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${formatoMegas.format(bytes / 1024)} KB`;
  }
  return `${formatoMegas.format(bytes / (1024 * 1024))} MB`;
}

// Validación previa en el cliente; el Backend vuelve a validar el contenido real del archivo.
export function validarArchivoConsentimiento(archivo: File): string | null {
  const nombre = archivo.name.toLowerCase();
  const extensionValida = EXTENSIONES_PERMITIDAS.some((extension) => nombre.endsWith(extension));
  // Algunos navegadores móviles no informan el tipo MIME: en ese caso basta la extensión.
  const mimeValido = archivo.type === '' || (MIMES_PERMITIDOS as readonly string[]).includes(archivo.type);
  if (!extensionValida || !mimeValido) {
    return 'Solo se aceptan archivos PDF, JPG, JPEG o PNG';
  }
  if (archivo.size === 0) {
    return 'El archivo está vacío';
  }
  if (archivo.size > TAMANO_MAXIMO_CONSENTIMIENTO) {
    return `El archivo pesa ${formatearTamano(archivo.size)}; el máximo es 5 MB`;
  }
  return null;
}

// Extrae el nombre de archivo de una cabecera Content-Disposition.
export function nombreDesdeContentDisposition(cabecera: unknown): string | null {
  if (typeof cabecera !== 'string') return null;
  const coincidencia = /filename="([^"]+)"/.exec(cabecera);
  return coincidencia?.[1] ?? null;
}

// Descarga un blob con el nombre indicado mediante un enlace temporal.
export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---------------------------------------------------------------------------
// Imágenes del catálogo (servicios)
// ---------------------------------------------------------------------------

export const TAMANO_MAXIMO_IMAGEN_CATALOGO = 2 * 1024 * 1024; // 2 MB, igual que el Backend

const EXTENSIONES_IMAGEN = ['.jpg', '.jpeg', '.png', '.webp'] as const;
const MIMES_IMAGEN = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;

export const ACEPTAR_IMAGEN_CATALOGO = [...EXTENSIONES_IMAGEN, ...MIMES_IMAGEN].join(',');

// Validación previa en el cliente; el Backend vuelve a validar el contenido real de la imagen.
export function validarImagenCatalogo(archivo: File): string | null {
  const nombre = archivo.name.toLowerCase();
  const extensionValida = EXTENSIONES_IMAGEN.some((extension) => nombre.endsWith(extension));
  const mimeValido = archivo.type === '' || (MIMES_IMAGEN as readonly string[]).includes(archivo.type);
  if (!extensionValida || !mimeValido) {
    return 'Solo se aceptan imágenes JPG, JPEG, PNG o WEBP';
  }
  if (archivo.size === 0) {
    return 'La imagen está vacía';
  }
  if (archivo.size > TAMANO_MAXIMO_IMAGEN_CATALOGO) {
    return `La imagen pesa ${formatearTamano(archivo.size)}; el máximo es 2 MB`;
  }
  return null;
}
