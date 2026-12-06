import { useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LoginFormulario } from '../schemas/auth.schema';
import { registrarManejadorSesionExpirada } from '../services/api';
import { cerrarSesion, iniciarSesion, obtenerSesion } from '../services/auth.service';
import type { SesionRespuesta, Usuario } from '../types/auth.types';

export interface AuthContextValor {
  usuario: Usuario | null;
  permisos: string[];
  cargando: boolean;
  // Mensaje a mostrar en /login cuando el backend invalidó la sesión (cuenta o rol desactivados).
  avisoSesion: string | null;
  tienePermiso: (clave: string) => boolean;
  login: (datos: LoginFormulario) => Promise<void>;
  logout: () => Promise<void>;
  refrescarSesion: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValor | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sesion, setSesion] = useState<SesionRespuesta | null>(null);
  const [cargando, setCargando] = useState(true);
  const [avisoSesion, setAvisoSesion] = useState<string | null>(null);

  // Hidrata la sesión desde la cookie HttpOnly al iniciar la aplicación.
  useEffect(() => {
    let vigente = true;
    obtenerSesion()
      .then((respuesta) => {
        if (vigente) setSesion(respuesta);
      })
      .catch((error: unknown) => {
        // 401 = no hay sesión: estado normal para un visitante.
        if (vigente && !(error instanceof AxiosError && error.response?.status === 401)) {
          console.error('No se pudo verificar la sesión', error);
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, []);

  useEffect(() => {
    registrarManejadorSesionExpirada((mensaje) => {
      setSesion(null);
      setAvisoSesion(mensaje);
      queryClient.clear();
    });
    return () => registrarManejadorSesionExpirada(null);
  }, [queryClient]);

  const login = useCallback(async (datos: LoginFormulario) => {
    const respuesta = await iniciarSesion(datos);
    setAvisoSesion(null);
    setSesion(respuesta);
  }, []);

  const logout = useCallback(async () => {
    try {
      await cerrarSesion();
    } finally {
      setSesion(null);
      setAvisoSesion(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const refrescarSesion = useCallback(async () => {
    try {
      setSesion(await obtenerSesion());
    } catch (error: unknown) {
      // Si el propio usuario quedó inactivo (o su rol), la sesión deja de ser válida.
      if (error instanceof AxiosError && error.response?.status === 401) {
        setSesion(null);
        queryClient.clear();
        return;
      }
      throw error;
    }
  }, [queryClient]);

  const valor = useMemo<AuthContextValor>(() => {
    const permisos = sesion?.permisos ?? [];
    const conjunto = new Set(permisos);
    return {
      usuario: sesion?.usuario ?? null,
      permisos,
      cargando,
      avisoSesion,
      tienePermiso: (clave) => conjunto.has(clave),
      login,
      logout,
      refrescarSesion,
    };
  }, [sesion, cargando, avisoSesion, login, logout, refrescarSesion]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
