import { Pencil, Power } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ETIQUETAS_ESPECIE, ETIQUETAS_TEMPERAMENTO } from '../../config/mascotas';
import { PERMISOS } from '../../config/permisos';
import { AlertaBravo } from '../../features/mascotas/AlertaBravo';
import { BadgeBravo, IconoEspecie } from '../../features/mascotas/BadgesMascota';
import { CambiarEstadoMascotaDialog } from '../../features/mascotas/CambiarEstadoMascotaDialog';
import { MascotaFormModal } from '../../features/mascotas/MascotaFormModal';
import { SeccionConsentimiento } from '../../features/mascotas/SeccionConsentimiento';
import { textoEdad } from '../../features/mascotas/textoEdad';
import { HistorialOrdenes } from '../../features/ordenes/HistorialOrdenes';
import { useMascota } from '../../hooks/useMascotas';
import { usePermiso } from '../../hooks/usePermiso';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Mascota } from '../../types/mascotas.types';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearTelefono } from '../../utils/documento';

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="text-texto">{children}</dd>
    </div>
  );
}

function ContenidoFicha({ mascota }: { mascota: Mascota }) {
  const verPropietarios = usePermiso(PERMISOS.propietariosGestionar);
  const [editando, setEditando] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);
  const { propietario } = mascota;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-control bg-marca-50 text-marca-700">
              <IconoEspecie especie={mascota.especie} className="size-6" />
            </span>
            <h1 className="text-xl font-bold text-texto sm:text-2xl">{mascota.nombre}</h1>
            {mascota.esBravo && <BadgeBravo className="px-3 py-1 text-sm" />}
            <BadgeEstado activo={mascota.activo} />
          </div>
          <p className="text-texto-suave">
            {ETIQUETAS_ESPECIE[mascota.especie]}
            {mascota.raza ? `, ${mascota.raza}` : ''}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variante="secundario" icono={<Pencil aria-hidden className="size-4" />} onClick={() => setEditando(true)}>
            Editar ficha
          </Button>
          <Button
            variante="fantasma"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => setCambiandoEstado(true)}
          >
            {mascota.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
      </div>

      {mascota.esBravo && (
        <div className="mb-6">
          <AlertaBravo notasManejo={mascota.descripcion} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          <Card className="p-5">
            <h2 className="mb-4 text-base font-bold text-texto">Datos de la mascota</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Temperamento">{ETIQUETAS_TEMPERAMENTO[mascota.temperamento]}</Dato>
              <Dato etiqueta="Edad">
                {textoEdad(mascota)}
                {mascota.fechaNacimiento && (
                  <span className="block text-xs text-texto-suave">
                    Nació el {formatearFechaCalendario(mascota.fechaNacimiento)}
                  </span>
                )}
              </Dato>
              <Dato etiqueta="Raza">{mascota.raza ?? <span className="text-texto-suave">Sin registrar</span>}</Dato>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-base font-bold text-texto">Propietario</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Dato etiqueta="Nombre">
                {verPropietarios ? (
                  <Link to={`/panel/propietarios/${propietario.id}`} className="font-medium text-marca-700 hover:underline">
                    {propietario.nombreCompleto}
                  </Link>
                ) : (
                  propietario.nombreCompleto
                )}
                {!propietario.activo && <span className="ml-2 text-xs text-texto-suave">(inactivo)</span>}
              </Dato>
              <Dato etiqueta="Documento">{propietario.documento}</Dato>
              <Dato etiqueta="Teléfono">
                <a href={`tel:${propietario.telefono.replace(/[^\d+]/g, '')}`} className="text-marca-700 hover:underline">
                  {formatearTelefono(propietario.telefono)}
                </a>
              </Dato>
            </dl>
          </Card>

          {!mascota.esBravo && (
            <Card className="p-5">
              <h2 className="mb-2 text-base font-bold text-texto">Notas de manejo</h2>
              {mascota.descripcion ? (
                <p className="whitespace-pre-line text-texto">{mascota.descripcion}</p>
              ) : (
                <p className="text-texto-suave">Sin notas. Agrega alergias, señas o cuidados especiales al editar la ficha.</p>
              )}
            </Card>
          )}
        </div>

        <SeccionConsentimiento mascota={mascota} />
      </div>

      <HistorialOrdenes origen="mascotas" id={mascota.id} />

      <MascotaFormModal abierto={editando} mascota={mascota} onCerrar={() => setEditando(false)} />
      <CambiarEstadoMascotaDialog mascota={cambiandoEstado ? mascota : null} onCerrar={() => setCambiandoEstado(false)} />
    </>
  );
}

export function MascotaFichaPage() {
  const id = Number(useParams().id);
  const consulta = useMascota(id);
  const noExiste = !Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO';

  return (
    <>
      <MetaPrivada titulo={consulta.data?.nombre ?? 'Ficha de mascota'} />
      <EnlaceVolver a="/panel/mascotas" texto="Mascotas" />
      {noExiste ? (
        <RecursoNoEncontrado
          mensaje="Esta mascota no existe o el enlace ya no es válido."
          volverA="/panel/mascotas"
          textoVolver="Ir a mascotas"
        />
      ) : (
        <EstadoConsulta
          cargando={consulta.isPending}
          error={consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={false}
          textoCargando="Cargando ficha"
          mensajeVacio=""
          onReintentar={() => void consulta.refetch()}
        >
          {consulta.data && <ContenidoFicha mascota={consulta.data} />}
        </EstadoConsulta>
      )}
    </>
  );
}
