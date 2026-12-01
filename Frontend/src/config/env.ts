const urlApiConfigurada: string | undefined = import.meta.env.VITE_API_URL;

// Base de la API. Por defecto usa el proxy de Vite (/api) en desarrollo.
export const API_BASE_URL: string = urlApiConfigurada && urlApiConfigurada.length > 0
  ? urlApiConfigurada
  : '/api';
