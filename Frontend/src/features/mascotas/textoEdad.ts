import type { MascotaResumen } from '../../types/mascotas.types';
import { formatearEdad } from '../../utils/fechas';

// Edad visible: la calculada por el servidor desde la fecha de nacimiento, o la registrada a mano.
export function textoEdad(mascota: Pick<MascotaResumen, 'edad' | 'edadManual'>): string {
  if (mascota.edad) return formatearEdad(mascota.edad);
  return mascota.edadManual ?? 'Sin dato';
}
