import { Camera, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { GestorFoto } from '../../components/GestorFoto';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { estaAbierta, ETIQUETAS_TIPO_ITEM } from '../../config/ordenes';
import { PERMISOS } from '../../config/permisos';
import { AlertaBravo } from '../../features/mascotas/AlertaBravo';
import { IconoEspecie } from '../../features/mascotas/BadgesMascota';
import { AccionCobro } from '../../features/ordenes/AccionCobro';
import { BotonesEstado, CambiarEstadoOrdenDialog, type CambioEstado } from '../../features/ordenes/AccionesEstado';
import { AvisoConsentimiento } from '../../features/ordenes/AvisoConsentimiento';
import { AlertasOrden, BadgeCobro, BadgeEstadoOrden } from '../../features/ordenes/BadgesOrden';
import { ResumenTotales } from '../../features/ordenes/ResumenTotales';
import { useOrden } from '../../hooks/useOrdenes';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Orden } from '../../types/ordenes.types';
import { formatearTelefono } from '../../utils/documento';
import { formatearFechaHora } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';

function ContenidoOrden({ orden }: { orden: Orden }) {
  const verMascotas = usePermiso(PERMISOS.mascotasGestionar);
  const verPropietarios = usePermiso(PERMISOS.propietariosGestionar);
  const [cambio, setCambio] = useState<CambioEstado | null>(null);
  const { mascota, propietario } = orden;
  const abierta = estaAbierta(orden.estado);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <IconoEspecie especie={mascota.especie} className="size-6 text-marca-700" />
            <h1 className="text-xl font-bold text-texto sm:text-2xl">Orden de {mascota.nombre}</h1>
            <BadgeEstadoOrden estado={orden.estado} />
            <BadgeCobro orden={orden} />
            <AlertasOrden orden={orden} />
          </div>
          <p className="text-texto-suave">
            {formatearFechaHora(orden.fechaAtencion)} · Registrada por {orden.registradaPor.nombreCompleto}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {orden.editable && (
            <Link to={`/panel/ordenes/${orden.id}/editar`} className={clasesBoton('secundario')}>
              <Pencil aria-hidden className="size-4" />
              Editar
            </Link>
          )}
          <BotonesEstado orden={orden} onElegir={setCambio} tamano="md" />
          <AccionCobro orden={orden} tamano="md" />
        </div>
      </div>

      {abierta && (mascota.esBravo || orden.faltaConsentimiento) && (
        <div className="mb-6 flex flex-col gap-3">
          {mascota.esBravo && <AlertaBravo notasManejo={mascota.descripcion} />}
          {orden.faltaConsentimiento && <AvisoConsentimiento mascota={mascota} />}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-base font-bold text-texto">Servicios y paquetes</h2>
          <ul className="divide-y divide-borde">
            {orden.items.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 py-3 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-texto">{item.descripcion}</p>
                  <p className="font-semibold text-texto tabular-nums">{formatearCOP(item.total)}</p>
                </div>
                <p className="text-sm text-texto-suave tabular-nums">
                  {ETIQUETAS_TIPO_ITEM[item.tipo]} · {item.cantidad} × {formatearCOP(item.precioUnitario)}
                </p>
                {item.incluye.length > 0 && (
                  <p className="text-xs text-texto-suave">Incluye: {item.incluye.map((s) => s.nombre).join(', ')}</p>
                )}
                {item.promocionDescripcion && (
                  <p className="text-sm text-exito tabular-nums">
                    {item.promocionDescripcion}: − {formatearCOP(item.descuento)}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <ResumenTotales subtotal={orden.subtotal} descuentoTotal={orden.descuentoTotal} total={orden.total} />
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-base font-bold text-texto">Mascota y propietario</h2>
            <p className="text-texto">
              {verMascotas ? (
                <Link to={`/panel/mascotas/${mascota.id}`} className="font-semibold text-marca-700 hover:underline">
                  {mascota.nombre}
                </Link>
              ) : (
                <span className="font-semibold">{mascota.nombre}</span>
              )}
              {mascota.raza ? `, ${mascota.raza}` : ''}
              {!mascota.activo && <span className="ml-2 text-xs text-texto-suave">(inactiva)</span>}
            </p>
            <div className="flex flex-col gap-0.5 text-sm">
              {verPropietarios ? (
                <Link to={`/panel/propietarios/${propietario.id}`} className="font-medium text-marca-700 hover:underline">
                  {propietario.nombreCompleto}
                </Link>
              ) : (
                <span className="font-medium text-texto">{propietario.nombreCompleto}</span>
              )}
              <span className="text-texto-suave">Documento {propietario.documento}</span>
              <a href={`tel:${propietario.telefono.replace(/[^\d+]/g, '')}`} className="text-marca-700 hover:underline">
                {formatearTelefono(propietario.telefono)}
              </a>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="mb-2 text-base font-bold text-texto">Observaciones</h2>
            {orden.observaciones ? (
              <p className="whitespace-pre-line text-texto">{orden.observaciones}</p>
            ) : (
              <p className="text-texto-suave">Sin observaciones.</p>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="text-base font-bold text-texto">Foto de la visita (opcional)</h2>
            <p className="mb-4 text-sm text-texto-suave">
              Registra cómo quedó {mascota.nombre} después de la atención.
            </p>
            <GestorFoto
              destino={{ tipo: 'visita', id: orden.id }}
              fotoUrl={orden.fotoUrl}
              alt={`Foto de ${mascota.nombre} en la visita`}
              tituloVisor={`Visita de ${mascota.nombre}`}
              claseVista="aspect-[4/3] w-full max-w-60 rounded-control"
              sinFoto={
                <span className="flex size-full flex-col items-center justify-center gap-1 rounded-control border-2 border-dashed border-borde text-texto-suave">
                  <Camera aria-hidden className="size-6" />
                  <span className="text-xs">Sin foto</span>
                </span>
              }
              bloqueoCarga={orden.admiteFoto ? null : 'Las órdenes canceladas no admiten una foto nueva.'}
              textoEliminar="Se eliminará la foto de esta visita. Podrás subir otra cuando quieras."
              vertical
            />
          </Card>
        </div>
      </div>

      <CambiarEstadoOrdenDialog cambio={cambio} onCerrar={() => setCambio(null)} />
    </>
  );
}

export function OrdenDetallePage() {
  const id = Number(useParams().id);
  const consulta = useOrden(id);
  const noExiste = !Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO';

  return (
    <>
      <MetaPrivada titulo={consulta.data ? `Orden de ${consulta.data.mascota.nombre}` : 'Orden de servicio'} />
      <EnlaceVolver a="/panel/ordenes" texto="Órdenes de servicio" />
      {noExiste ? (
        <RecursoNoEncontrado
          mensaje="Esta orden no existe o el enlace ya no es válido."
          volverA="/panel/ordenes"
          textoVolver="Ir a órdenes"
        />
      ) : (
        <EstadoConsulta
          cargando={consulta.isPending}
          error={consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={false}
          textoCargando="Cargando orden"
          mensajeVacio=""
          onReintentar={() => void consulta.refetch()}
        >
          {consulta.data && <ContenidoOrden orden={consulta.data} />}
        </EstadoConsulta>
      )}
    </>
  );
}
