import { Link, useSearchParams } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Alert } from '../../components/ui/Alert';
import { clasesBoton } from '../../components/ui/Button';
import { CajaFormulario } from '../../features/ventas/CajaFormulario';
import { useOrdenPorCobrar, usePropietarioParaVenta } from '../../hooks/useVentas';
import { extraerMensajeError } from '../../services/api';

// Caja que parte de una orden concreta ("Cobrar orden").
function CajaDesdeOrden({ ordenId }: { ordenId: number }) {
  const orden = useOrdenPorCobrar(ordenId);
  const propietario = usePropietarioParaVenta(orden.data?.propietario.id ?? null);

  // Una recarga fallida posterior no debe desmontar la caja que ya está en uso.
  if (orden.data && propietario.data) {
    return <CajaFormulario propietarioInicial={propietario.data} ordenInicial={ordenId} />;
  }
  if (orden.isError) {
    return (
      <Alert tono="error" titulo="No se puede cobrar esta orden">
        <p>{extraerMensajeError(orden.error)}</p>
        <Link to="/panel/ventas/nueva" className={clasesBoton('secundario', 'sm', 'mt-3')}>
          Empezar una venta vacía
        </Link>
      </Alert>
    );
  }
  return (
    <EstadoConsulta
      cargando={!propietario.isError}
      error={propietario.isError ? extraerMensajeError(propietario.error) : null}
      vacio={false}
      textoCargando="Cargando orden"
      mensajeVacio=""
      onReintentar={() => void propietario.refetch()}
    >
      {null}
    </EstadoConsulta>
  );
}

export function VentaNuevaPage() {
  const [parametros] = useSearchParams();
  const ordenId = Number(parametros.get('orden'));
  const desdeOrden = Number.isInteger(ordenId) && ordenId > 0;

  return (
    <>
      <MetaPrivada titulo="Nueva venta" />
      <EnlaceVolver a="/panel/ventas" texto="Ventas" />
      <EncabezadoPagina titulo="Nueva venta" descripcion="Cobra órdenes de servicio y productos en un mismo recibo." />
      {desdeOrden ? (
        <CajaDesdeOrden key={ordenId} ordenId={ordenId} />
      ) : (
        <CajaFormulario key="vacia" propietarioInicial={null} ordenInicial={null} />
      )}
    </>
  );
}
