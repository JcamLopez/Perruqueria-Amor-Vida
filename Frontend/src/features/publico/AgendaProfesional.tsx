import { Check, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { urlArchivoPublico } from '../../config/env';
import type { TrabajadorAgenda } from '../../types/trabajadores.types';
import { textoDias } from '../../utils/citas';
import { cn } from '../../utils/cn';

// Iniciales para quien aún no tiene foto: "Camila" → "C", "Ana María" → "AM".
function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('');
}

export function AvatarProfesional({ nombre, fotoUrl, className }: { nombre: string; fotoUrl: string | null; className?: string }) {
  // Sin foto, o si no carga, se muestran las iniciales.
  const [fotoFallida, setFotoFallida] = useState<string | null>(null);
  const foto = fotoUrl ? urlArchivoPublico(fotoUrl) : null;
  const fotoVisible = foto !== fotoFallida ? foto : null;
  return fotoVisible ? (
    <img
      src={fotoVisible}
      onError={() => setFotoFallida(fotoVisible)}
      alt={`Foto de ${nombre}`}
      loading="lazy"
      className={cn('size-12 shrink-0 rounded-full border border-borde bg-superficie object-cover', className)}
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'flex size-12 shrink-0 items-center justify-center rounded-full bg-marca-50 font-bold text-marca-700',
        className,
      )}
    >
      {iniciales(nombre)}
    </span>
  );
}

function OpcionProfesional({
  marcada,
  onElegir,
  titulo,
  detalle,
  dias,
  nota,
  avatar,
}: {
  marcada: boolean;
  onElegir: () => void;
  titulo: string;
  detalle: string | null;
  dias?: string;
  nota?: string;
  avatar: ReactNode;
}) {
  return (
    <label
      className={cn(
        'relative flex min-w-0 cursor-pointer items-center gap-3 rounded-control border bg-superficie p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-acento-500',
        marcada ? 'border-marca-700 ring-1 ring-marca-700' : 'border-borde hover:border-marca-100',
      )}
    >
      <input type="radio" name="profesional" checked={marcada} onChange={onElegir} className="sr-only" />
      {avatar}
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold break-words text-texto">{titulo}</span>
        {detalle && <span className="text-xs break-words text-texto-suave">{detalle}</span>}
        {dias && <span className="text-xs font-semibold text-marca-700">{dias}</span>}
        {nota && <span className="text-xs text-texto-suave">{nota}</span>}
      </span>
      {marcada && (
        <span aria-hidden className="ml-auto flex size-5 shrink-0 items-center justify-center rounded-full bg-marca-700 text-white">
          <Check className="size-3" strokeWidth={3.5} />
        </span>
      )}
    </label>
  );
}

interface SelectorProfesionalProps {
  trabajadores: TrabajadorAgenda[];
  // '' = cualquier profesional disponible.
  valor: string;
  onCambiar: (valor: string) => void;
}

export function SelectorProfesional({ trabajadores, valor, onCambiar }: SelectorProfesionalProps) {
  return (
    <div role="radiogroup" aria-label="Profesional" className="grid gap-2 sm:grid-cols-2">
      <OpcionProfesional
        marcada={valor === ''}
        onElegir={() => onCambiar('')}
        titulo="Cualquier profesional disponible"
        detalle="Te asignamos a quien atienda ese día."
        avatar={
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-acento-50 text-marca-700">
            <Users className="size-5" />
          </span>
        }
      />
      {trabajadores.map((trabajador) => (
        <OpcionProfesional
          key={trabajador.id}
          marcada={valor === String(trabajador.id)}
          onElegir={() => onCambiar(String(trabajador.id))}
          titulo={trabajador.nombrePublico}
          detalle={trabajador.especialidad}
          dias={textoDias(trabajador.diasAtencion)}
          nota={trabajador.cerradoHoy ? 'Hoy ya no recibe reservas' : undefined}
          avatar={<AvatarProfesional nombre={trabajador.nombrePublico} fotoUrl={trabajador.fotoUrl} />}
        />
      ))}
    </div>
  );
}
