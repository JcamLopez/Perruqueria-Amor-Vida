import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';
import { obtenerSalud } from '../services/api';
import type { RespuestaSalud } from '../types/salud.types';

type EstadoConexion =
  | { tipo: 'cargando' }
  | { tipo: 'conectado'; datos: RespuestaSalud }
  | { tipo: 'error'; mensaje: string };

// Vista temporal de la fase 0A: confirma que Tailwind y la conexión con /api/health funcionan.
export default function EstadoPage() {
  const [estado, setEstado] = useState<EstadoConexion>({ tipo: 'cargando' });

  useEffect(() => {
    let activo = true;

    obtenerSalud()
      .then((datos) => {
        if (activo) setEstado({ tipo: 'conectado', datos });
      })
      .catch((error: unknown) => {
        if (!activo) return;
        const mensaje = error instanceof Error ? error.message : 'Error desconocido';
        setEstado({ tipo: 'error', mensaje });
      });

    return () => {
      activo = false;
    };
  }, []);

  const colorEstado = cn(
    'rounded-lg px-4 py-3 text-sm font-medium',
    estado.tipo === 'conectado' && 'bg-emerald-100 text-emerald-800',
    estado.tipo === 'error' && 'bg-rose-100 text-rose-800',
    estado.tipo === 'cargando' && 'bg-amber-100 text-amber-800',
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <section className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Perruquería Amor y Vida</h1>
        <p className="text-sm text-slate-600">Fase 0A: verificación de base del proyecto.</p>

        <div className={colorEstado} role="status">
          {estado.tipo === 'cargando' && 'Comprobando conexión con la API...'}
          {estado.tipo === 'conectado' && `API conectada: ${estado.datos.mensaje}`}
          {estado.tipo === 'error' && `No se pudo conectar con la API: ${estado.mensaje}`}
        </div>
      </section>
    </main>
  );
}
