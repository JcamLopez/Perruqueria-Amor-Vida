import { zodResolver } from '@hookform/resolvers/zod';
import { Gift, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useConsultaFidelizacion } from '../../hooks/usePublico';
import {
  consultaDocumentoSchema,
  type ConsultaDocumentoEntrada,
  type ConsultaDocumentoSalida,
} from '../../schemas/publico.schema';
import { extraerMensajeError } from '../../services/api';
import type { ProgresoPublico } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { BarraProgreso } from '../fidelizacion/BarraProgreso';
import { Seccion } from './Seccion';
import { MENSAJES_ESTADO, textoAvancePublico, textoFaltantePublico, textoPeriodoPublico } from './textosPublicos';

function TarjetaPremio({ progreso }: { progreso: ProgresoPublico }) {
  const completa = progreso.estado !== 'EN_PROGRESO';
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-bold text-texto">{progreso.titulo}</h3>
        <p className="flex items-start gap-1.5 text-sm text-texto-suave">
          <Gift aria-hidden className="mt-0.5 size-4 shrink-0 text-marca-700" />
          Premio: {progreso.recompensa}
        </p>
      </div>
      <BarraProgreso porcentaje={progreso.porcentaje} etiqueta={`Avance en ${progreso.titulo}`} completa={completa} />
      <p className="text-sm font-semibold text-texto tabular-nums">{textoAvancePublico(progreso)}</p>
      <p
        className={cn(
          'rounded-control px-3 py-2 text-sm font-semibold',
          progreso.estado === 'META_ALCANZADA' ? 'bg-exito-50 text-exito' : 'bg-marca-50 text-marca-700',
        )}
      >
        {MENSAJES_ESTADO[progreso.estado]}
        {progreso.estado === 'EN_PROGRESO' && (
          <span className="block font-normal tabular-nums">{textoFaltantePublico(progreso)}</span>
        )}
      </p>
      <p className="text-xs text-texto-suave">{textoPeriodoPublico(progreso)}</p>
    </Card>
  );
}

export function ConsultorPremios() {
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

  return (
    <Seccion
      id="premios"
      titulo="Consulta tus puntos y premios"
      descripcion="Escribe tu número de documento y mira cuánto te falta para tu próximo premio."
      className="border-y border-borde bg-superficie"
    >
      <form
        onSubmit={handleSubmit(({ documento }) => consulta.mutate(documento))}
        noValidate
        className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-start"
      >
        <div className="min-w-0 flex-1">
          <Input
            etiqueta="Número de documento"
            inputMode="numeric"
            autoComplete="off"
            maxLength={15}
            error={errors.documento?.message}
            {...register('documento', { onChange: () => consulta.reset() })}
          />
        </div>
        <Button
          type="submit"
          cargando={consulta.isPending}
          icono={<Search aria-hidden className="size-4" />}
          className="sm:mt-[1.625rem]"
        >
          Consultar
        </Button>
      </form>

      <div aria-live="polite" className="mt-5">
        {consulta.isError && <Alert tono="error">{extraerMensajeError(consulta.error)}</Alert>}
        {resultado && !resultado.encontrado && <Alert tono="info">{resultado.mensaje}</Alert>}
        {resultado?.encontrado && (
          <div className="flex flex-col gap-4">
            <p className="text-lg font-bold text-texto">¡Hola, {resultado.nombre}!</p>
            {resultado.campanas.length === 0 ? (
              <Alert tono="info">Por ahora no hay campañas de premios activas. ¡Vuelve pronto!</Alert>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {resultado.campanas.map((progreso) => (
                  <TarjetaPremio key={progreso.id} progreso={progreso} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Seccion>
  );
}
