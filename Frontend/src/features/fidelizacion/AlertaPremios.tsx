import { Gift } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { PERMISOS } from '../../config/permisos';
import { useProgreso } from '../../hooks/useFidelizacion';
import { useAlgunPermiso, usePermiso } from '../../hooks/usePermiso';
import { RedimirPremioDialog, type PremioPorEntregar } from './RedimirPremioDialog';

interface AlertaPremiosProps {
  propietarioId: number;
  // Texto de apoyo según dónde se muestre (caja o recibo).
  contexto: 'caja' | 'recibo';
}

// Aviso destacado con las metas que el cliente ya alcanzó y aún no se le han entregado.
export function AlertaPremios({ propietarioId, contexto }: AlertaPremiosProps) {
  const puedeConsultar = useAlgunPermiso([PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]);
  const puedeRedimir = usePermiso(PERMISOS.fidelizacionRedimir);
  const consulta = useProgreso(propietarioId, { pendientes: true, habilitado: puedeConsultar });
  const [premio, setPremio] = useState<PremioPorEntregar | null>(null);

  const datos = consulta.data;
  if (!datos || datos.campanas.length === 0) return null;

  return (
    <section
      aria-label="Premios por entregar"
      className="flex flex-col gap-3 rounded-tarjeta border-2 border-acento-500 bg-acento-50 p-4 print:hidden"
    >
      <div className="flex items-start gap-3">
        <Gift aria-hidden className="mt-0.5 size-5 shrink-0 text-marca-700" />
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-bold text-texto">
            {contexto === 'recibo' ? '¡Esta compra completó una meta!' : '¡Este cliente tiene premios por entregar!'}
          </h2>
          <p className="text-sm text-texto">
            {datos.propietario.nombreCompleto} alcanzó {datos.campanas.length === 1 ? 'una meta' : 'estas metas'} de
            fidelización.
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {datos.campanas.map((progreso) => (
          <li
            key={progreso.campana.id}
            className="flex flex-col gap-2 rounded-control bg-superficie p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex flex-col">
              <span className="font-semibold text-texto">{progreso.campana.titulo}</span>
              <span className="text-sm text-texto-suave">
                {progreso.campana.recompensa}
                {progreso.premiosPendientes > 1 && ` · ${progreso.premiosPendientes} por entregar`}
              </span>
            </span>
            {puedeRedimir && (
              <Button
                tamano="sm"
                className="self-start sm:self-auto"
                onClick={() =>
                  setPremio({
                    campanaId: progreso.campana.id,
                    titulo: progreso.campana.titulo,
                    recompensa: progreso.campana.recompensa,
                    propietarioId,
                    nombreCliente: datos.propietario.nombreCompleto,
                  })
                }
              >
                Registrar entrega del premio
              </Button>
            )}
          </li>
        ))}
      </ul>
      <RedimirPremioDialog premio={premio} onCerrar={() => setPremio(null)} />
    </section>
  );
}
