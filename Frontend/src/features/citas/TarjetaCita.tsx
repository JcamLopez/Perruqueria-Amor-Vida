import {
  CalendarClock,
  CalendarDays,
  Check,
  ClipboardPlus,
  ExternalLink,
  MessageCircle,
  NotebookPen,
  Phone,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { Cita, EstadoCita } from '../../types/citas.types';
import { ETIQUETA_ESTADO_CITA, ETIQUETA_TAMANO, enlaceConfirmacionCliente, textoCuando, textoItems } from '../../utils/citas';
import { cn } from '../../utils/cn';
import { formatearCOP } from '../../utils/moneda';

export type AccionTarjeta = 'CONFIRMAR' | 'REPROGRAMAR' | 'CANCELAR' | 'ATENDER' | 'NOTAS';

const TONO_ESTADO: Readonly<Record<EstadoCita, 'acento' | 'marca' | 'exito' | 'neutro'>> = {
  PENDIENTE: 'acento',
  CONFIRMADA: 'marca',
  ATENDIDA: 'exito',
  CANCELADA: 'neutro',
};

interface TarjetaCitaProps {
  cita: Cita;
  negocio: string;
  puedeCrearOrden: boolean;
  ocupado: boolean;
  onAccion: (cita: Cita, accion: AccionTarjeta) => void;
}

export function TarjetaCita({ cita, negocio, puedeCrearOrden, ocupado, onAccion }: TarjetaCitaProps) {
  const activa = cita.estado === 'PENDIENTE' || cita.estado === 'CONFIRMADA';
  const whatsapp = activa ? enlaceConfirmacionCliente(cita, negocio) : null;
  return (
    <Card className={cn('flex flex-col gap-4 p-4 sm:p-5', !activa && 'opacity-90')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold break-words text-texto">{cita.nombreMascota}</span>
            <span className="text-sm text-texto-suave">
              {cita.especie === 'PERRO' ? 'Perro' : 'Gato'} · {ETIQUETA_TAMANO[cita.tamano].toLowerCase()}
            </span>
          </p>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-marca-700 first-letter:uppercase">
            <CalendarDays aria-hidden className="size-4 shrink-0" />
            <span className="first-letter:uppercase">{textoCuando(cita)}</span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge tono={TONO_ESTADO[cita.estado]}>{ETIQUETA_ESTADO_CITA[cita.estado]}</Badge>
          <span className="font-mono text-xs text-texto-suave">{cita.codigo}</span>
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div className="flex flex-col">
          <dt className="text-xs text-texto-suave">Cliente</dt>
          <dd className="break-words text-texto">
            {cita.nombreCliente}
            {cita.documentoCliente && <span className="text-texto-suave"> · CC {cita.documentoCliente}</span>}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-xs text-texto-suave">WhatsApp</dt>
          <dd>
            <a href={`tel:+57${cita.telefono}`} className="inline-flex items-center gap-1.5 text-marca-700 hover:underline">
              <Phone aria-hidden className="size-3.5" />
              {cita.telefono}
            </a>
          </dd>
        </div>
        <div className="flex flex-col sm:col-span-2">
          <dt className="text-xs text-texto-suave">Solicita</dt>
          <dd className="text-texto">
            {textoItems(cita)} · <span className="tabular-nums">estimado {formatearCOP(cita.estimado)}</span>
          </dd>
        </div>
        {cita.observaciones && (
          <div className="flex flex-col sm:col-span-2">
            <dt className="text-xs text-texto-suave">Observaciones del cliente</dt>
            <dd className="break-words text-texto">{cita.observaciones}</dd>
          </div>
        )}
        {cita.notasInternas && (
          <div className="flex flex-col rounded-control bg-fondo px-3 py-2 sm:col-span-2">
            <dt className="text-xs text-texto-suave">Notas internas</dt>
            <dd className="break-words text-texto">{cita.notasInternas}</dd>
          </div>
        )}
      </dl>

      <div className="flex flex-wrap gap-2 border-t border-borde pt-3">
        {cita.estado === 'PENDIENTE' && (
          <Button
            tamano="sm"
            icono={<Check aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={() => onAccion(cita, 'CONFIRMAR')}
          >
            Confirmar
          </Button>
        )}
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className={clasesBoton('secundario', 'sm')}>
            <MessageCircle aria-hidden className="size-4" />
            {cita.estado === 'CONFIRMADA' ? 'Confirmar por WhatsApp' : 'Escribir por WhatsApp'}
          </a>
        )}
        {activa && puedeCrearOrden && !cita.ordenServicioId && (
          <Link to={`/panel/ordenes/nueva?cita=${cita.id}`} className={clasesBoton('secundario', 'sm')}>
            <ClipboardPlus aria-hidden className="size-4" />
            Crear orden
          </Link>
        )}
        {cita.ordenServicioId && puedeCrearOrden && (
          <Link to={`/panel/ordenes/${cita.ordenServicioId}`} className={clasesBoton('fantasma', 'sm')}>
            <ExternalLink aria-hidden className="size-4" />
            Ver orden
          </Link>
        )}
        {activa && (
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<CalendarClock aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={() => onAccion(cita, 'REPROGRAMAR')}
          >
            Reprogramar
          </Button>
        )}
        {cita.estado === 'CONFIRMADA' && (
          <Button variante="fantasma" tamano="sm" disabled={ocupado} onClick={() => onAccion(cita, 'ATENDER')}>
            Marcar atendida
          </Button>
        )}
        <Button
          variante="fantasma"
          tamano="sm"
          icono={<NotebookPen aria-hidden className="size-4" />}
          disabled={ocupado}
          onClick={() => onAccion(cita, 'NOTAS')}
        >
          Notas
        </Button>
        {activa && (
          <Button
            variante="fantasma"
            tamano="sm"
            icono={<X aria-hidden className="size-4" />}
            disabled={ocupado}
            onClick={() => onAccion(cita, 'CANCELAR')}
            className="text-peligro hover:bg-peligro-50 hover:text-peligro"
          >
            Cancelar
          </Button>
        )}
      </div>
      {cita.gestionadoPor && (
        <p className="-mt-2 text-xs text-texto-suave">Último cambio: {cita.gestionadoPor.nombreCompleto}</p>
      )}
    </Card>
  );
}
