import { useId, useState } from 'react';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { Paginacion } from '../../components/Paginacion';
import { PERMISOS } from '../../config/permisos';
import { useProgreso, useRedenciones } from '../../hooks/useFidelizacion';
import { useAlgunPermiso, usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import { RedencionesTabla } from './RedencionesTabla';
import { RedimirPremioDialog, type PremioPorEntregar } from './RedimirPremioDialog';
import { TarjetaProgreso } from './TarjetaProgreso';

// Sección de la ficha del propietario: avance en campañas activas y premios ya entregados.
export function FidelizacionPropietario({ propietarioId, nombre }: { propietarioId: number; nombre: string }) {
  const idTitulo = useId();
  const puedeConsultar = useAlgunPermiso([PERMISOS.fidelizacionGestionar, PERMISOS.fidelizacionRedimir]);
  const puedeRedimir = usePermiso(PERMISOS.fidelizacionRedimir);
  const [pagina, setPagina] = useState(1);
  const [premio, setPremio] = useState<PremioPorEntregar | null>(null);
  const progreso = useProgreso(propietarioId, { habilitado: puedeConsultar });
  const redenciones = useRedenciones({ propietarioId, pagina, porPagina: 5 }, puedeConsultar);
  if (!puedeConsultar) return null;

  const campanas = progreso.data?.campanas ?? [];
  const entregas = redenciones.data;

  return (
    <section aria-labelledby={idTitulo} className="mt-6 flex flex-col gap-3">
      <h2 id={idTitulo} className="text-base font-bold text-texto">
        Fidelización
      </h2>
      <EstadoConsulta
        cargando={progreso.isPending}
        error={progreso.isError ? extraerMensajeError(progreso.error) : null}
        vacio={campanas.length === 0}
        textoCargando="Cargando progreso"
        mensajeVacio="No hay campañas de fidelización activas en este momento."
        onReintentar={() => void progreso.refetch()}
      >
        <div className="grid gap-3 md:grid-cols-2">
          {campanas.map((item) => (
            <TarjetaProgreso
              key={item.campana.id}
              progreso={item}
              onRedimir={
                puedeRedimir
                  ? (actual) =>
                      setPremio({
                        campanaId: actual.campana.id,
                        titulo: actual.campana.titulo,
                        recompensa: actual.campana.recompensa,
                        propietarioId,
                        nombreCliente: nombre,
                      })
                  : undefined
              }
            />
          ))}
        </div>
      </EstadoConsulta>

      {entregas && entregas.total > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-texto">Premios entregados</h3>
          <RedencionesTabla redenciones={entregas.datos} mostrarCliente={false} />
          <Paginacion
            pagina={entregas.pagina}
            porPagina={entregas.porPagina}
            total={entregas.total}
            actualizando={redenciones.isPlaceholderData}
            onCambiarPagina={setPagina}
            sustantivo={{ singular: 'premio', plural: 'premios' }}
          />
        </div>
      )}
      <RedimirPremioDialog premio={premio} onCerrar={() => setPremio(null)} />
    </section>
  );
}
