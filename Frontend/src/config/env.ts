const urlApiConfigurada: string | undefined = import.meta.env.VITE_API_URL;

// Base de la API. Por defecto usa el proxy de Vite (/api) en desarrollo.
export const API_BASE_URL: string = urlApiConfigurada && urlApiConfigurada.length > 0
  ? urlApiConfigurada
  : '/api';

// Origen de los archivos públicos (/uploads/...). Si la API está en otro dominio, las imágenes
// se piden a ese mismo dominio; si se usa el proxy de Vite (/api), basta la ruta relativa.
const ORIGEN_ARCHIVOS: string = /^https?:\/\//.test(API_BASE_URL) ? new URL(API_BASE_URL).origin : '';

export function urlArchivoPublico(ruta: string): string {
  // Las URLs completas (archivos en la nube) se usan tal cual.
  return /^https?:\/\//i.test(ruta) ? ruta : `${ORIGEN_ARCHIVOS}${ruta}`;
}
