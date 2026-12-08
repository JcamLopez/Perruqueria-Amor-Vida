import { useParams, useSearchParams } from 'react-router-dom';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { Alert } from '../../components/ui/Alert';
import { OrdenFormulario } from '../../features/ordenes/OrdenFormulario';
import { useCita } from '../../hooks/useCitas';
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

function OrdenDesdeCita({ id }: { id: number }) {
  const consulta = useCita(Number.isInteger(id) && id > 0 ? id : null);
  if (!Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO') {
    return (
      <RecursoNoEncontrado mensaje="Esta cita no existe o el enlace ya no es válido." volverA="/panel/citas" textoVolver="Ir a citas" />
    );
  }
  const cita = consulta.data;
  const disponible = cita && !cita.ordenServicioId && (cita.estado === 'PENDIENTE' || cita.estado === 'CONFIRMADA');
  return (
    <EstadoConsulta
      cargando={consulta.isPending}
      error={consulta.isError ? extraerMensajeError(consulta.error) : null}
      vacio={false}
      textoCargando="Cargando cita"
      mensajeVacio=""
      onReintentar={() => void consulta.refetch()}
    >
      {cita &&
        (disponible ? (
          <OrdenFormulario key={`cita-${cita.id}`} orden={null} cita={cita} />
        ) : (
          <Alert tono="info">Esta cita ya fue atendida, cancelada o tiene una orden registrada.</Alert>
        ))}
    </EstadoConsulta>
  );
}

export function OrdenFormPage() {
  const parametro = useParams().id;
  const citaParametro = useSearchParams()[0].get('cita');
  const titulo = parametro ? 'Editar orden' : 'Nueva orden';

  return (
    <>
      <MetaPrivada titulo={titulo} />
      <EnlaceVolver
        a={parametro ? `/panel/ordenes/${parametro}` : citaParametro ? '/panel/citas' : '/panel/ordenes'}
        texto={parametro ? 'Detalle de la orden' : citaParametro ? 'Citas' : 'Órdenes de servicio'}
      />
      <EncabezadoPagina titulo={titulo} />
      {parametro ? (
        <EditarOrden id={Number(parametro)} />
      ) : citaParametro ? (
        <OrdenDesdeCita id={Number(citaParametro)} />
      ) : (
        <OrdenFormulario key="nueva" orden={null} />
      )}
    </>
  );
}
