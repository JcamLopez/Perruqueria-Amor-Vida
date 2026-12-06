import type { ResultadoCambioEstadoPropietario } from '../../types/propietarios.types';

function mascotasEnTexto(total: number): string {
  return total === 1 ? '1 mascota' : `${total} mascotas`;
}

// Texto del diálogo de confirmación: avisa la desactivación en cascada de sus mascotas activas.
export function textoConfirmarEstadoPropietario(activo: boolean, mascotasActivas: number): string {
  if (!activo) {
    return 'Podrás volver a registrarle mascotas y atenciones. Sus mascotas seguirán inactivas: actívalas una por una desde su ficha.';
  }
  let cascada = 'No tiene mascotas activas.';
  if (mascotasActivas === 1) {
    cascada = 'También se desactivará su mascota activa. Al reactivarlo, tendrás que activarla desde su ficha.';
  } else if (mascotasActivas > 1) {
    cascada = `También se desactivarán sus ${mascotasActivas} mascotas activas. Al reactivarlo, tendrás que activarlas una por una.`;
  }
  return `${cascada} Su historial se conserva.`;
}

export function mensajeEstadoPropietarioCambiado(resultado: ResultadoCambioEstadoPropietario): string {
  if (resultado.activo) return 'Propietario activado';
  return resultado.mascotasDesactivadas > 0
    ? `Propietario desactivado, junto con ${mascotasEnTexto(resultado.mascotasDesactivadas)}`
    : 'Propietario desactivado';
}
