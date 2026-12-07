export type Especie = 'PERRO' | 'GATO';
export type Temperamento = 'DOCIL' | 'NERVIOSO' | 'BRAVO';
export type TipoArchivoConsentimiento = 'pdf' | 'jpg' | 'png';

export interface Edad {
  anios: number;
  meses: number;
}

export interface EstadoConsentimiento {
  tieneConsentimiento: boolean;
  fechaCarga: string | null;
  tipo: TipoArchivoConsentimiento | null;
}

export interface MascotaResumen {
  id: number;
  propietarioId: number;
  nombre: string;
  especie: Especie;
  raza: string | null;
  fechaNacimiento: string | null;
  edadManual: string | null;
  edad: Edad | null;
  temperamento: Temperamento;
  esBravo: boolean;
  descripcion: string | null;
  activo: boolean;
  consentimiento: EstadoConsentimiento;
  // Ruta autenticada de la foto de perfil (privada), o null si no tiene.
  fotoUrl: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface PropietarioDeMascota {
  id: number;
  documento: string;
  nombreCompleto: string;
  telefono: string;
  activo: boolean;
}

export interface Mascota extends MascotaResumen {
  propietario: PropietarioDeMascota;
}

export interface FiltrosMascotas {
  q?: string;
  propietarioId?: number;
  especie?: Especie;
  esBravo?: boolean;
  activo?: boolean;
  pagina: number;
  porPagina: number;
}

export interface MascotaPayload {
  propietarioId: number;
  nombre: string;
  especie: Especie;
  raza: string | null;
  fechaNacimiento: string | null;
  edadManual: string | null;
  temperamento: Temperamento;
  descripcion: string | null;
}

export interface ResultadoSubidaConsentimiento {
  reemplazado: boolean;
  consentimiento: EstadoConsentimiento;
}
