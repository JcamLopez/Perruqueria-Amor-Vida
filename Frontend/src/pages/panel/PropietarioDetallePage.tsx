import { ChevronRight, Pencil, Plus, Power } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EnlaceVolver } from '../../components/EnlaceVolver';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { RecursoNoEncontrado } from '../../components/RecursoNoEncontrado';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PERMISOS } from '../../config/permisos';
import { BadgeBravo, BadgeConsentimiento, IconoEspecie } from '../../features/mascotas/BadgesMascota';
import { MascotaFormModal } from '../../features/mascotas/MascotaFormModal';
import { textoEdad } from '../../features/mascotas/textoEdad';
import { FidelizacionPropietario } from '../../features/fidelizacion/FidelizacionPropietario';
import { HistorialOrdenes } from '../../features/ordenes/HistorialOrdenes';
import { ComprasPropietario } from '../../features/ventas/ComprasPropietario';
import { PropietarioFormModal } from '../../features/propietarios/PropietarioFormModal';
import { usePermiso } from '../../hooks/usePermiso';
import { useCambiarEstadoPropietario, usePropietario } from '../../hooks/usePropietarios';
import {
  mensajeEstadoPropietarioCambiado,
  textoConfirmarEstadoPropietario,
} from '../../features/propietarios/textosEstadoPropietario';
import { useToast } from '../../hooks/useToast';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { MascotaResumen } from '../../types/mascotas.types';
import type { PropietarioDetalle } from '../../types/propietarios.types';
import { cn } from '../../utils/cn';
import { formatearFecha } from '../../utils/fechas';
import { formatearTelefono } from '../../utils/documento';

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd className="text-texto">{children}</dd>
    </div>
  );
}

function FilaMascota({ mascota, enlazar }: { mascota: MascotaResumen; enlazar: boolean }) {
  const contenido = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-marca-50 text-marca-700">
        <IconoEspecie especie={mascota.especie} className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-texto">{mascota.nombre}</span>
          {mascota.esBravo && <BadgeBravo />}
          {!mascota.activo && <BadgeEstado activo={false} />}
        </span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-texto-suave">
          {mascota.raza ? `${mascota.raza}, ${textoEdad(mascota).toLowerCase()}` : textoEdad(mascota)}
          <BadgeConsentimiento consentimiento={mascota.consentimiento} />
        </span>
      </span>
      {enlazar && <ChevronRight aria-hidden className="size-5 shrink-0 text-texto-suave" />}
    </>
  );
  const clases = cn(
    'flex items-center gap-3 px-4 py-3',
    mascota.esBravo && 'shadow-[inset_3px_0_0_var(--color-peligro)]',
    !mascota.activo && 'opacity-75',
  );
  return enlazar ? (
    <Link to={`/panel/mascotas/${mascota.id}`} className={cn(clases, 'transition-colors hover:bg-marca-50/50')}>
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  );
}

function ContenidoPropietario({ propietario }: { propietario: PropietarioDetalle }) {
  const toast = useToast();
  const navegar = useNavigate();
  const gestionaMascotas = usePermiso(PERMISOS.mascotasGestionar);
  const cambiarEstado = useCambiarEstadoPropietario();
  const [editando, setEditando] = useState(false);
  const [confirmandoEstado, setConfirmandoEstado] = useState(false);
  const [agregandoMascota, setAgregandoMascota] = useState(false);

  async function confirmarEstado() {
    const activar = !propietario.activo;
    try {
      const resultado = await cambiarEstado.mutateAsync({ id: propietario.id, activo: activar });
      toast.exito(mensajeEstadoPropietarioCambiado(resultado));
      setConfirmandoEstado(false);
    } catch (error: unknown) {
      toast.error(extraerMensajeError(error));
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-texto sm:text-2xl">{propietario.nombreCompleto}</h1>
            <BadgeEstado activo={propietario.activo} />
          </div>
          <p className="text-texto-suave">Documento {propietario.documento}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variante="secundario"
            icono={<Pencil aria-hidden className="size-4" />}
            onClick={() => setEditando(true)}
          >
            Editar datos
          </Button>
          <Button
            variante="fantasma"
            icono={<Power aria-hidden className="size-4" />}
            onClick={() => setConfirmandoEstado(true)}
          >
            {propietario.activo ? 'Desactivar' : 'Activar'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
        <Card className="p-5">
          <h2 className="mb-4 text-base font-bold text-texto">Contacto</h2>
          <dl className="flex flex-col gap-4">
            <Dato etiqueta="Teléfono">
              <a href={`tel:${propietario.telefono.replace(/[^\d+]/g, '')}`} className="text-marca-700 hover:underline">
                {formatearTelefono(propietario.telefono)}
              </a>
            </Dato>
            <Dato etiqueta="Correo">
              {propietario.correo ? (
                <a href={`mailto:${propietario.correo}`} className="break-all text-marca-700 hover:underline">
                  {propietario.correo}
                </a>
              ) : (
                <span className="text-texto-suave">Sin registrar</span>
              )}
            </Dato>
            <Dato etiqueta="Dirección">
              {propietario.direccion ?? <span className="text-texto-suave">Sin registrar</span>}
            </Dato>
            <Dato etiqueta="Cliente desde">{formatearFecha(propietario.creadoEn)}</Dato>
          </dl>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-borde p-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold text-texto">
              Mascotas <span className="font-normal text-texto-suave">({propietario.mascotas.length})</span>
            </h2>
            {gestionaMascotas && (
              <Button
                tamano="sm"
                icono={<Plus aria-hidden className="size-4" />}
                disabled={!propietario.activo}
                onClick={() => setAgregandoMascota(true)}
              >
                Agregar mascota
              </Button>
            )}
          </div>
          {!propietario.activo && gestionaMascotas && (
            <p className="border-b border-borde bg-fondo px-5 py-3 text-sm text-texto-suave">
              Activa al propietario para registrarle mascotas nuevas.
            </p>
          )}
          {propietario.mascotas.length > 0 ? (
            <ul className="divide-y divide-borde">
              {propietario.mascotas.map((mascota) => (
                <li key={mascota.id}>
                  <FilaMascota mascota={mascota} enlazar={gestionaMascotas} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-texto-suave">Este propietario aún no tiene mascotas registradas.</p>
          )}
        </Card>
      </div>

      <HistorialOrdenes origen="propietarios" id={propietario.id} />
      <ComprasPropietario propietarioId={propietario.id} />
      <FidelizacionPropietario propietarioId={propietario.id} nombre={propietario.nombreCompleto} />

      <PropietarioFormModal abierto={editando} propietario={propietario} onCerrar={() => setEditando(false)} />

      {gestionaMascotas && (
        <MascotaFormModal
          abierto={agregandoMascota}
          mascota={null}
          propietarioInicial={propietario}
          onCerrar={() => setAgregandoMascota(false)}
          onAgregada={(mascota) => void navegar(`/panel/mascotas/${mascota.id}`)}
        />
      )}

      <ConfirmDialog
        abierto={confirmandoEstado}
        titulo={propietario.activo ? `¿Desactivar a ${propietario.nombreCompleto}?` : `¿Activar a ${propietario.nombreCompleto}?`}
        textoConfirmar={propietario.activo ? 'Desactivar propietario' : 'Activar propietario'}
        variante={propietario.activo ? 'peligro' : 'primario'}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => void confirmarEstado()}
        onCancelar={() => setConfirmandoEstado(false)}
      >
        {textoConfirmarEstadoPropietario(
          propietario.activo,
          propietario.mascotas.filter((mascota) => mascota.activo).length,
        )}
      </ConfirmDialog>
    </>
  );
}

export function PropietarioDetallePage() {
  const id = Number(useParams().id);
  const consulta = usePropietario(id);
  const noExiste = !Number.isInteger(id) || id <= 0 || extraerCodigoError(consulta.error) === 'NO_ENCONTRADO';

  return (
    <>
      <MetaPrivada titulo={consulta.data?.nombreCompleto ?? 'Propietario'} />
      <EnlaceVolver a="/panel/propietarios" texto="Propietarios" />
      {noExiste ? (
        <RecursoNoEncontrado
          mensaje="Este propietario no existe o el enlace ya no es válido."
          volverA="/panel/propietarios"
          textoVolver="Ir a propietarios"
        />
      ) : (
        <EstadoConsulta
          cargando={consulta.isPending}
          error={consulta.isError ? extraerMensajeError(consulta.error) : null}
          vacio={false}
          textoCargando="Cargando propietario"
          mensajeVacio=""
          onReintentar={() => void consulta.refetch()}
        >
          {consulta.data && <ContenidoPropietario propietario={consulta.data} />}
        </EstadoConsulta>
      )}
    </>
  );
}
