import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { eliminarFoto, obtenerFotoPrivada, subirFoto, type DestinoFoto } from '../services/fotos.service';
import { CLAVE_FOTOS, CLAVE_MASCOTAS, CLAVE_ORDENES, CLAVE_PROPIETARIOS } from './clavesConsulta';

// Foto privada lista para <img>. La URL incluye la versión, así que nunca queda vieja en caché.
export function useFotoPrivada(url: string | null) {
  const consulta = useQuery({
    queryKey: [...CLAVE_FOTOS, url],
    queryFn: () => obtenerFotoPrivada(url ?? ''),
    enabled: url !== null,
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  });

  // El enlace temporal se crea por componente y se libera al desmontar o cambiar de foto.
  const blob = consulta.data;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setSrc(null);
      return;
    }
    const enlace = URL.createObjectURL(blob);
    setSrc(enlace);
    return () => URL.revokeObjectURL(enlace);
  }, [blob]);

  return { src: url === null ? null : src, cargando: url !== null && consulta.isPending, error: consulta.isError };
}

// La foto de la mascota se ve en su ficha, el listado y las órdenes; la de la visita en la orden y el historial.
function useAlCambiarFoto() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CLAVE_MASCOTAS }),
      queryClient.invalidateQueries({ queryKey: CLAVE_ORDENES }),
      queryClient.invalidateQueries({ queryKey: CLAVE_PROPIETARIOS }),
    ]);
  };
}

export function useSubirFoto() {
  const alCambiar = useAlCambiarFoto();
  return useMutation({
    mutationFn: ({
      destino,
      archivo,
      alProgresar,
    }: {
      destino: DestinoFoto;
      archivo: File;
      alProgresar: (porcentaje: number) => void;
    }) => subirFoto(destino, archivo, alProgresar),
    onSuccess: alCambiar,
  });
}

export function useEliminarFoto() {
  const alCambiar = useAlCambiarFoto();
  return useMutation({
    mutationFn: (destino: DestinoFoto) => eliminarFoto(destino),
    onSuccess: alCambiar,
  });
}
