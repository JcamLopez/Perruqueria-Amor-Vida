import { Printer } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { Button } from '../../components/ui/Button';
import { Recibo } from '../../features/ventas/Recibo';
import { numeroVenta } from '../../features/ventas/textosVenta';
import { useVenta } from '../../hooks/useVentas';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';

export function VentaDetallePage() {
  const id = Number(useParams().id);
  const consulta = useVenta(id);
  const noExiste = !Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO';

  return (
    <>
      <MetaPrivada titulo={consulta.data ? `Recibo ${numeroVenta(consulta.data.id)}` : 'Recibo'} />
      <div className="mx-auto mb-4 flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 print:hidden">
        <EnlaceVolver a="/panel/ventas" texto="Ventas" />
        {consulta.data && (
          <Button variante="secundario" icono={<Printer aria-hidden className="size-4" />} onClick={() => window.print()}>
            Imprimir
          </Button>
        )}
      </div>
      {noExiste ? (
        <RecursoNoEncontrado
          mensaje="Esta venta no existe o el enlace ya no es válido."
          volverA="/panel/ventas"
          textoVolver="Ir a ventas"
        />
      ) : (
        <EstadoConsulta
          cargando={consulta.isPending}
          error={consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={false}
          textoCargando="Cargando recibo"
          mensajeVacio=""
          onReintentar={() => void consulta.refetch()}
        >
          {consulta.data && <Recibo venta={consulta.data} />}
        </EstadoConsulta>
      )}
    </>
  );
}
