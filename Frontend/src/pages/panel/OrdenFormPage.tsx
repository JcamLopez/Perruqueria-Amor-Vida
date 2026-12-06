import { useParams } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { Alert } from '../../components/ui/Alert';
import { OrdenFormulario } from '../../features/ordenes/OrdenFormulario';
import { useOrden } from '../../hooks/useOrdenes';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';

function EditarOrden({ id }: { id: number }) {
  // El formulario se inicializa una sola vez: debe partir de datos recién consultados.
  const consulta = useOrden(id, { refrescarAlMontar: true });
  const noExiste = !Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO';

  if (noExiste) {
    return (
      <RecursoNoEncontrado
        mensaje="Esta orden no existe o el enlace ya no es válido."
        volverA="/panel/ordenes"
        textoVolver="Ir a órdenes"
      />
    );
  }
  return (
    <EstadoConsulta
      cargando={consulta.isPending || !consulta.isFetchedAfterMount}
      error={consulta.isError ? extraerMensajeError(consulta.error) : null}
      vacio={false}
      textoCargando="Cargando orden"
      mensajeVacio=""
      onReintentar={() => void consulta.refetch()}
    >
      {consulta.data &&
        (consulta.data.editable ? (
          <OrdenFormulario key={consulta.data.id} orden={consulta.data} />
        ) : (
          <Alert tono="info">Esta orden ya no se puede editar.</Alert>
        ))}
    </EstadoConsulta>
  );
}

export function OrdenFormPage() {
  const parametro = useParams().id;
  const titulo = parametro ? 'Editar orden' : 'Nueva orden';

  return (
    <>
      <MetaPrivada titulo={titulo} />
      <EnlaceVolver
        a={parametro ? `/panel/ordenes/${parametro}` : '/panel/ordenes'}
        texto={parametro ? 'Detalle de la orden' : 'Órdenes de servicio'}
      />
      <EncabezadoPagina titulo={titulo} />
      {parametro ? <EditarOrden id={Number(parametro)} /> : <OrdenFormulario key="nueva" orden={null} />}
    </>
  );
}
