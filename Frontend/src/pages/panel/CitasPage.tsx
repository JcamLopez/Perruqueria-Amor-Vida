import { CalendarCheck, CalendarDays, Clock, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { clasesBoton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { PERMISOS } from '../../config/permisos';
import { GestionCitaModal, type ModoGestion } from '../../features/citas/GestionCitaModal';
import { TarjetaCita, type AccionTarjeta } from '../../features/citas/TarjetaCita';
import { NOMBRE_POR_DEFECTO } from '../../features/publico/textosPublicos';
import { useCitas, useGestionarCita, useResumenCitas } from '../../hooks/useCitas';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermiso } from '../../hooks/usePermiso';
import { useCatalogoPublico } from '../../hooks/usePublico';
import { useToast } from '../../hooks/useToast';
import { extraerMensajeError } from '../../services/api';
import type { Cita, EstadoCita } from '../../types/citas.types';
import { cn } from '../../utils/cn';
import { hoyCalendario } from '../../utils/fechas';

type Pestana = EstadoCita | 'TODAS';

const PESTANAS: Array<{ valor: Pestana; etiqueta: string }> = [
  { valor: 'PENDIENTE', etiqueta: 'Pendientes' },
  { valor: 'CONFIRMADA', etiqueta: 'Confirmadas' },
  { valor: 'ATENDIDA', etiqueta: 'Atendidas' },
  { valor: 'CANCELADA', etiqueta: 'Canceladas' },
  { valor: 'TODAS', etiqueta: 'Todas' },
];

const POR_PAGINA = 20;

export function CitasPage() {
  const toast = useToast();
  const puedeCrearOrden = usePermiso(PERMISOS.ordenesGestionar);
  const negocio = useCatalogoPublico().data?.negocio.nombreComercial || NOMBRE_POR_DEFECTO;
  const resumen = useResumenCitas();
  const gestion = useGestionarCita();
  const [pestana, setPestana] = useState<Pestana>('PENDIENTE');
  const [busqueda, setBusqueda] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);
  const [modal, setModal] = useState<{ cita: Cita; modo: ModoGestion } | null>(null);
  const [confirmacion, setConfirmacion] = useState<{ cita: Cita; accion: 'CANCELAR' | 'ATENDER' } | null>(null);
  const busquedaDiferida = useDebounce(busqueda, 300);

  // Activas en orden de llegada; las cerradas, de la más reciente a la más antigua.
  const cerradas = pestana === 'ATENDIDA' || pestana === 'CANCELADA' || pestana === 'TODAS';
  const citas = useCitas({
    pagina,
    porPagina: POR_PAGINA,
    direccion: cerradas ? 'desc' : 'asc',
    ...(pestana !== 'TODAS' ? { estado: pestana } : {}),
    ...(busquedaDiferida.trim() ? { busqueda: busquedaDiferida.trim() } : {}),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
  });

  const cambiarFiltro = <T,>(asignar: (valor: T) => void) => (valor: T) => {
    asignar(valor);
    setPagina(1);
  };

  function alAccion(cita: Cita, accion: AccionTarjeta) {
    if (accion === 'CANCELAR' || accion === 'ATENDER') setConfirmacion({ cita, accion });
    else setModal({ cita, modo: accion });
  }

  function confirmarAccion() {
    if (!confirmacion) return;
    const { cita, accion } = confirmacion;
    gestion.mutate(
      { id: cita.id, accion: { accion } },
      {
        onSuccess: () => toast.exito(accion === 'CANCELAR' ? 'Cita cancelada' : 'Cita marcada como atendida'),
        onError: (falla) => toast.error(extraerMensajeError(falla)),
        onSettled: () => setConfirmacion(null),
      },
    );
  }

  const tarjetasResumen = [
    { icono: Clock, etiqueta: 'Pendientes por confirmar', valor: resumen.data?.pendientes, accion: () => cambiarFiltro(setPestana)('PENDIENTE') },
    { icono: CalendarCheck, etiqueta: 'Para hoy', valor: resumen.data?.hoy, accion: () => {
      setDesde(hoyCalendario());
      setHasta(hoyCalendario());
      cambiarFiltro(setPestana)('TODAS');
    } },
    { icono: CalendarDays, etiqueta: 'Próximos 7 días', valor: resumen.data?.proximas, accion: null },
  ];

  const datos = citas.data;
  const hayFiltros = Boolean(busquedaDiferida.trim() || desde || hasta);

  return (
    <>
      <MetaPrivada titulo="Citas" />
      <EncabezadoPagina
        titulo="Citas"
        descripcion="Solicitudes de la página pública. Confírmalas, reprográmalas o conviértelas en orden."
        accion={
          <a href="/#agendar" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
            <ExternalLink aria-hidden className="size-4" />
            Ver formulario público
          </a>
        }
      />

      <ul className="mb-6 grid gap-3 sm:grid-cols-3">
        {tarjetasResumen.map(({ icono: Icono, etiqueta, valor, accion }) => {
          const contenido = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-50 text-marca-700">
                <Icono aria-hidden className="size-5" />
              </span>
              <span className="flex flex-col text-left">
                <span className="text-2xl font-extrabold text-texto tabular-nums">{valor ?? '—'}</span>
                <span className="text-sm text-texto-suave">{etiqueta}</span>
              </span>
            </>
          );
          const clases = 'flex w-full items-center gap-3 rounded-tarjeta border border-borde bg-superficie p-4 shadow-suave';
          return (
            <li key={etiqueta}>
              {accion ? (
                <button type="button" onClick={accion} className={cn(clases, 'transition-colors hover:border-marca-100')}>
                  {contenido}
                </button>
              ) : (
                <div className={clases}>{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mb-4 flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar por estado"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {PESTANAS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              aria-pressed={pestana === opcion.valor}
              onClick={() => cambiarFiltro(setPestana)(opcion.valor)}
              className={cn(
                'h-10 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors',
                pestana === opcion.valor
                  ? 'border-marca-700 bg-marca-700 text-white'
                  : 'border-borde bg-superficie text-texto hover:border-marca-700 hover:text-marca-700',
              )}
            >
              {opcion.etiqueta}
              {opcion.valor === 'PENDIENTE' && (resumen.data?.pendientes ?? 0) > 0 && (
                <span className="ml-2 rounded-full bg-acento-500 px-1.5 text-xs text-white tabular-nums">
                  {resumen.data?.pendientes}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-end">
          <CampoBusqueda
            etiqueta="Buscar citas"
            placeholder="Nombre, WhatsApp, mascota o código"
            valor={busqueda}
            onCambiar={cambiarFiltro(setBusqueda)}
          />
          <Input etiqueta="Desde" type="date" value={desde} onChange={(e) => cambiarFiltro(setDesde)(e.target.value)} />
          <Input etiqueta="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => cambiarFiltro(setHasta)(e.target.value)} />
        </div>
        {(desde || hasta) && (
          <button
            type="button"
            onClick={() => {
              setDesde('');
              setHasta('');
              setPagina(1);
            }}
            className="self-start text-sm font-semibold text-marca-700 hover:underline"
          >
            Quitar filtro de fechas
          </button>
        )}
      </div>

      <EstadoConsulta
        cargando={citas.isPending}
        error={citas.isError ? extraerMensajeError(citas.error) : null}
        vacio={datos?.total === 0}
        textoCargando="Cargando citas"
        mensajeVacio={
          hayFiltros
            ? 'No hay citas con esos filtros.'
            : pestana === 'PENDIENTE'
              ? 'No hay solicitudes pendientes. ¡Todo al día!'
              : 'No hay citas en esta vista.'
        }
        onReintentar={() => void citas.refetch()}
      >
        {datos && (
          <>
            <ul className="flex flex-col gap-3">
              {datos.datos.map((cita) => (
                <li key={cita.id}>
                  <TarjetaCita
                    cita={cita}
                    negocio={negocio}
                    puedeCrearOrden={puedeCrearOrden}
                    ocupado={gestion.isPending}
                    onAccion={alAccion}
                  />
                </li>
              ))}
            </ul>
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={citas.isPlaceholderData}
              onCambiarPagina={setPagina}
              sustantivo={{ singular: 'cita', plural: 'citas' }}
            />
          </>
        )}
      </EstadoConsulta>

      <GestionCitaModal cita={modal?.cita ?? null} modo={modal?.modo ?? 'NOTAS'} onCerrar={() => setModal(null)} />
      <ConfirmDialog
        abierto={confirmacion !== null}
        titulo={confirmacion?.accion === 'CANCELAR' ? 'Cancelar cita' : 'Marcar como atendida'}
        textoConfirmar={confirmacion?.accion === 'CANCELAR' ? 'Cancelar cita' : 'Marcar atendida'}
        variante={confirmacion?.accion === 'CANCELAR' ? 'peligro' : 'primario'}
        cargando={gestion.isPending}
        onConfirmar={confirmarAccion}
        onCancelar={() => setConfirmacion(null)}
      >
        {confirmacion?.accion === 'CANCELAR'
          ? `La cita de ${confirmacion.cita.nombreMascota} (${confirmacion.cita.codigo}) quedará cancelada. No se puede reabrir.`
          : `La cita de ${confirmacion?.cita.nombreMascota ?? ''} quedará como atendida. Si vas a registrar el servicio, usa “Crear orden”.`}
      </ConfirmDialog>
    </>
  );
}
