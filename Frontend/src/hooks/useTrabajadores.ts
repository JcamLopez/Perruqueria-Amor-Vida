import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarHorario,
  actualizarTrabajador,
  cambiarMiDia,
  cambiarEstadoTrabajador,
  crearTrabajador,
  eliminarFotoTrabajador,
  listarTrabajadores,
  listarTrabajadoresDeCitas,
  listarTrabajadoresPublicos,
  listarUsuariosSinPerfil,
  restablecerPasswordTrabajador,
  subirFotoTrabajador,
  vincularTrabajador,
} from '../services/trabajadores.service';
import type {
  ActualizarTrabajadorPayload,
  CrearTrabajadorPayload,
  Jornada,
  VincularTrabajadorPayload,
} from '../types/trabajadores.types';
import { CLAVE_CATALOGO_PUBLICO, CLAVE_CITAS, CLAVE_TRABAJADORES } from './clavesConsulta';
import { CLAVE_USUARIOS } from './useUsuarios';

export function useTrabajadores() {
  return useQuery({ queryKey: [...CLAVE_TRABAJADORES, 'lista'], queryFn: listarTrabajadores });
}

export function useUsuariosSinPerfil(habilitado: boolean) {
  return useQuery({
    queryKey: [...CLAVE_TRABAJADORES, 'usuarios-disponibles'],
    queryFn: listarUsuariosSinPerfil,
    enabled: habilitado,
  });
}

// Cualquier cambio del equipo afecta usuarios, la agenda pública y las citas del panel.
function useAlCambiar() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [CLAVE_TRABAJADORES, CLAVE_USUARIOS, CLAVE_CITAS, CLAVE_CATALOGO_PUBLICO].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCrearTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (datos: CrearTrabajadorPayload) => crearTrabajador(datos), onSuccess: alCambiar });
}

export function useVincularTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (datos: VincularTrabajadorPayload) => vincularTrabajador(datos), onSuccess: alCambiar });
}

export function useActualizarTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarTrabajadorPayload }) => actualizarTrabajador(id, datos),
    onSuccess: alCambiar,
  });
}

export function useActualizarHorario() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, horarios }: { id: number; horarios: Jornada[] }) => actualizarHorario(id, horarios),
    onSuccess: alCambiar,
  });
}

export function useCambiarEstadoTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => cambiarEstadoTrabajador(id, activo),
    onSuccess: alCambiar,
  });
}

export function useRestablecerPasswordTrabajador() {
  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) => restablecerPasswordTrabajador(id, password),
  });
}

export function useSubirFotoTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({
    mutationFn: ({ id, archivo, alProgresar }: { id: number; archivo: File; alProgresar: (porcentaje: number) => void }) =>
      subirFotoTrabajador(id, archivo, alProgresar),
    onSuccess: alCambiar,
  });
}

export function useEliminarFotoTrabajador() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (id: number) => eliminarFotoTrabajador(id), onSuccess: alCambiar });
}

export function useTrabajadoresDeCitas(habilitado = true) {
  return useQuery({
    queryKey: [...CLAVE_CITAS, 'trabajadores'],
    queryFn: ({ signal }) => listarTrabajadoresDeCitas(signal),
    enabled: habilitado,
  });
}

// Página pública.
export function useTrabajadoresPublicos() {
  return useQuery({
    queryKey: [...CLAVE_CATALOGO_PUBLICO, 'trabajadores'],
    queryFn: ({ signal }) => listarTrabajadoresPublicos(signal),
    staleTime: 60_000,
  });
}

export function useCambiarMiDia() {
  const alCambiar = useAlCambiar();
  return useMutation({ mutationFn: (cerrado: boolean) => cambiarMiDia(cerrado), onSuccess: alCambiar });
}
