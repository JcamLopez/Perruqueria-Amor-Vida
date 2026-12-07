import { useState } from 'react';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Card } from '../../components/ui/Card';
import { PERMISOS } from '../../config/permisos';
import { PestanasFidelizacion } from '../../features/fidelizacion/PestanasFidelizacion';
import { RedimirPremioDialog, type PremioPorEntregar } from '../../features/fidelizacion/RedimirPremioDialog';
import { SelectorClienteFidelizacion } from '../../features/fidelizacion/SelectorClienteFidelizacion';
import { TarjetaProgreso } from '../../features/fidelizacion/TarjetaProgreso';
import { useProgreso } from '../../hooks/useFidelizacion';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerMensajeError } from '../../services/api';
import type { PropietarioFidelizacion } from '../../types/fidelizacion.types';

export function FidelizacionProgresoPage() {
  const puedeRedimir = usePermiso(PERMISOS.fidelizacionRedimir);
  const [cliente, setCliente] = useState<PropietarioFidelizacion | null>(null);
  const [premio, setPremio] = useState<PremioPorEntregar | null>(null);
  const progreso = useProgreso(cliente?.id ?? null);
  const campanas = progreso.data?.campanas ?? [];

  return (
    <>
      <MetaPrivada titulo="Progreso de fidelización" />
      <EncabezadoPagina
        titulo="Progreso de clientes"
        descripcion="Consulta cuánto lleva un cliente en cada campaña activa y registra la entrega de sus premios."
      />
      <PestanasFidelizacion />

      <Card className="mb-4 p-4">
        <SelectorClienteFidelizacion seleccion={cliente} onSeleccionar={setCliente} />
      </Card>

      {cliente === null ? (
        <Card className="p-8 text-texto-suave">Busca a un cliente por su documento o nombre para ver su avance.</Card>
      ) : (
        <EstadoConsulta
          cargando={progreso.isPending}
          error={progreso.isError ? extraerMensajeError(progreso.error) : null}
          vacio={campanas.length === 0}
          textoCargando="Calculando progreso"
          mensajeVacio="No hay campañas activas en este momento."
          onReintentar={() => void progreso.refetch()}
        >
          <div className="grid gap-4 md:grid-cols-2">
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
                          propietarioId: cliente.id,
                          nombreCliente: cliente.nombreCompleto,
                        })
                    : undefined
                }
              />
            ))}
          </div>
        </EstadoConsulta>
      )}
      <RedimirPremioDialog premio={premio} onCerrar={() => setPremio(null)} />
    </>
  );
}
