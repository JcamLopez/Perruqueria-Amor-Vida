import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Crown, Gift, Heart, Loader2, PartyPopper, Search, Sparkles } from 'lucide-react';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import { useConsultaFidelizacion } from '../../hooks/usePublico';
import {
  consultaDocumentoSchema,
  type ConsultaDocumentoEntrada,
  type ConsultaDocumentoSalida,
} from '../../schemas/publico.schema';
import { extraerMensajeError } from '../../services/api';
import type { ProgresoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { BarraPremio } from './BarraPremio';
import {
  MENSAJES_ESTADO,
  mensajeMotivador,
  textoAvancePublico,
  textoFaltantePublico,
  textoPeriodoPublico,
} from './textosPublicos';

const ICONOS_ESTADO = {
  EN_PROGRESO: Sparkles,
  META_ALCANZADA: PartyPopper,
  REDIMIDO: CheckCircle2,
} as const;

function TarjetaPremio({ progreso, indice }: { progreso: ProgresoPublico; indice: number }) {
  const completa = progreso.estado !== 'EN_PROGRESO';
  const Icono = ICONOS_ESTADO[progreso.estado];
  return (
    <article
      className="flex min-w-0 flex-col gap-4 rounded-tarjeta border border-borde bg-superficie p-5 shadow-suave motion-safe:animate-aparecer"
      style={{ animationDelay: `${indice * 80}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg leading-snug font-bold text-texto">{progreso.titulo}</h3>
          <p className="flex items-start gap-1.5 text-sm text-texto-suave">
            <Gift aria-hidden className="mt-0.5 size-4 shrink-0 text-marca-700" />
            <span>
              Premio: <span className="font-semibold text-texto">{progreso.recompensa}</span>
            </span>
          </p>
        </div>
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            progreso.estado === 'META_ALCANZADA' ? 'bg-exito-50 text-exito' : 'bg-marca-50 text-marca-700',
          )}
        >
          <Icono aria-hidden className="size-5" />
        </span>
      </div>

      <BarraPremio porcentaje={progreso.porcentaje} etiqueta={`Avance en ${progreso.titulo}`} completa={completa} />
      <p className="text-sm font-semibold text-texto tabular-nums">{textoAvancePublico(progreso)}</p>

      <div
        className={cn(
          'rounded-control px-4 py-3',
          progreso.estado === 'META_ALCANZADA' ? 'bg-exito-50' : 'bg-marca-50',
        )}
      >
        <p
          className={cn(
            'text-sm font-bold',
            progreso.estado === 'META_ALCANZADA' ? 'text-exito' : 'text-marca-700',
          )}
        >
          {MENSAJES_ESTADO[progreso.estado]}
          {progreso.estado === 'EN_PROGRESO' && (
            <span className="tabular-nums"> · {textoFaltantePublico(progreso)}</span>
          )}
        </p>
        <p className="mt-0.5 text-sm text-texto">{mensajeMotivador(progreso)}</p>
      </div>
      <p className="text-xs text-texto-suave">{textoPeriodoPublico(progreso)}</p>
    </article>
  );
}

export function ConsultorPremios() {
  const idCampo = useId();
  const idError = useId();
  const revelar = useAnimacionEntrada<HTMLDivElement>();
  const consulta = useConsultaFidelizacion();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ConsultaDocumentoEntrada, unknown, ConsultaDocumentoSalida>({
    resolver: zodResolver(consultaDocumentoSchema),
    defaultValues: { documento: '' },
  });
  const resultado = consulta.data;
  const errorCampo = errors.documento?.message;

  return (
    <section id="premios" aria-labelledby="premios-titulo" className="scroll-mt-16 bg-superficie py-14 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* Tarjeta de club: superficie morada sólida con la firma visual del logo. */}
        <div
          ref={revelar}
          data-revelar
          className="relative overflow-hidden rounded-modal bg-marca-700 px-5 py-8 text-white shadow-xl shadow-marca-700/20 sm:px-10 sm:py-12"
        >
          <Heart
            aria-hidden
            className="pointer-events-none absolute -top-10 -right-10 size-48 text-white/10 sm:size-64"
            strokeWidth={1.25}
          />
          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
            <div className="flex flex-col gap-4">
              <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
                <Crown aria-hidden className="size-4" />
                Club de premios
              </p>
              <h2 id="premios-titulo" className="text-3xl leading-tight font-extrabold sm:text-4xl">
                Consulta tus puntos y premios
              </h2>
              <span aria-hidden className="costura w-24" />
              <p className="text-base text-white/85">
                Cada visita y cada compra suman. Escribe tu número de documento y mira cuánto te falta para tu próximo
                premio.
              </p>
            </div>

            <form
              onSubmit={handleSubmit(({ documento }) => consulta.mutate(documento))}
              noValidate
              className="flex flex-col gap-3 rounded-tarjeta bg-superficie p-4 text-texto shadow-lg sm:p-5"
            >
              <label htmlFor={idCampo} className="text-sm font-semibold">
                Número de documento
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id={idCampo}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={15}
                  placeholder="Ej. 1023456789"
                  aria-invalid={errorCampo ? true : undefined}
                  aria-describedby={errorCampo ? idError : undefined}
                  className={cn(
                    'h-13 w-full min-w-0 rounded-control sm:flex-1 border bg-superficie px-4 text-lg tracking-wide tabular-nums placeholder:text-base placeholder:tracking-normal placeholder:text-texto-suave/70 focus:border-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento-500/40',
                    errorCampo ? 'border-peligro' : 'border-borde',
                  )}
                  {...register('documento', { onChange: () => consulta.reset() })}
                />
                <button
                  type="submit"
                  disabled={consulta.isPending}
                  className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-control bg-marca-700 px-6 text-base font-semibold text-white transition-colors hover:bg-marca-800 disabled:opacity-70"
                >
                  {consulta.isPending ? (
                    <Loader2 aria-hidden className="size-5 animate-spin" />
                  ) : (
                    <Search aria-hidden className="size-5" />
                  )}
                  Consultar
                </button>
              </div>
              {errorCampo && (
                <p id={idError} className="text-sm font-medium text-peligro">
                  {errorCampo}
                </p>
              )}
              <p className="text-xs text-texto-suave">Solo mostramos tu primer nombre y el avance de tus premios.</p>
            </form>
          </div>
        </div>

        <div aria-live="polite" className="mt-8">
          {consulta.isError && (
            <p className="rounded-tarjeta border border-peligro/25 bg-peligro-50 px-5 py-4 text-sm font-medium text-peligro motion-safe:animate-aparecer">
              {extraerMensajeError(consulta.error)}
            </p>
          )}
          {resultado && !resultado.encontrado && (
            <p className="rounded-tarjeta border border-borde bg-crema px-5 py-4 text-base text-texto motion-safe:animate-aparecer">
              {resultado.mensaje}
            </p>
          )}
          {resultado?.encontrado && (
            <div className="flex flex-col gap-5">
              <p className="text-2xl font-extrabold text-texto motion-safe:animate-aparecer">
                ¡Hola, {resultado.nombre}! <span aria-hidden>🐾</span>
              </p>
              {resultado.campanas.length === 0 ? (
                <p className="rounded-tarjeta border border-borde bg-crema px-5 py-4 text-base text-texto">
                  Por ahora no hay campañas de premios activas. ¡Vuelve pronto!
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {resultado.campanas.map((progreso, indice) => (
                    <TarjetaPremio key={progreso.id} progreso={progreso} indice={indice} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
