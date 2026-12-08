import { CalendarCheck, CalendarDays, Clock, DoorClosed, DoorOpen, ExternalLink, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Alert } from '../../components/ui/Alert';
import { Button, clasesBoton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { PERMISOS } from '../../config/permisos';
import { TarjetaCita, type AccionTarjeta } from '../../features/citas/TarjetaCita';
import { abrirPestanaWhatsapp, enviarWhatsapp } from '../../features/citas/whatsappConfirmacion';
import { NOMBRE_POR_DEFECTO } from '../../features/publico/textosPublicos';
import { useAuth } from '../../hooks/useAuth';
import { useCitas, useGestionarCita, useResumenCitas } from '../../hooks/useCitas';
import { useDebounce } from '../../hooks/useDebounce';
import { usePermiso } from '../../hooks/usePermiso';
import { useCatalogoPublico } from '../../hooks/usePublico';
import { useToast } from '../../hooks/useToast';
import { useCambiarMiDia, useTrabajadoresDeCitas } from '../../hooks/useTrabajadores';
import { extraerMensajeError } from '../../services/api';
import type { Cita } from '../../types/citas.types';
import { enlaceConfirmacionCliente, enlaceSinCupo } from '../../utils/citas';
import { cn } from '../../utils/cn';
import { hoyCalendario } from '../../utils/fechas';

type Pestana = 'PENDIENTE' | 'CONFIRMADA' | 'HISTORIAL';
type EstadoHistorial = 'ATENDIDA' | 'CANCELADA';

const PESTANAS: Array<{ valor: Pestana; etiqueta: string; corta: string }> = [
  { valor: 'PENDIENTE', etiqueta: 'Pendientes por confirmar', corta: 'Pendientes' },
  { valor: 'CONFIRMADA', etiqueta: 'Citas reservadas', corta: 'Reservadas' },
  { valor: 'HISTORIAL', etiqueta: 'Historial', corta: 'Historial' },
];

const POR_PAGINA = 20;

export function CitasPage() {
  const toast = useToast();
  const puedeVerOrden = usePermiso(PERMISOS.ordenesGestionar);
  const gestionaEquipo = usePermiso(PERMISOS.usuariosGestionar);
  const negocio = useCatalogoPublico().data?.negocio.nombreComercial || NOMBRE_POR_DEFECTO;
  const resumen = useResumenCitas();
  const gestion = useGestionarCita();
  // null = aún no elige: se usa la vista por defecto según quién entra.
  const [pestanaElegida, setPestana] = useState<Pestana | null>(null);
  const [historial, setHistorial] = useState<EstadoHistorial>('ATENDIDA');
  const [enlaceBloqueado, setEnlaceBloqueado] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);
  // '' = todos; 'mias' = las del usuario en sesión; un id = las de ese profesional.
  const [profesionalElegido, setProfesional] = useState<string | null>(null);
  const { usuario } = useAuth();
  const equipo = useTrabajadoresDeCitas();
  const miPerfil = (equipo.data ?? []).find((trabajador) => trabajador.usuarioId === usuario?.id);
  const soyTrabajador = miPerfil !== undefined;
  const miDia = useCambiarMiDia();
  const horaEntrega = resumen.data?.horaLimiteEntregaMascota ?? null;
  // Administrador: rol del sistema o quien gestiona el equipo (nunca por nombre de rol).
  const esAdmin = Boolean(usuario?.rol.esSistema) || gestionaEquipo;
  const vistaTrabajador = !esAdmin && soyTrabajador;
  // Hasta saber si es trabajador no se pinta la lista, para no mostrar primero las de todos.
  const definiendoVista = !esAdmin && equipo.isPending;
  const pestana: Pestana = pestanaElegida ?? (vistaTrabajador ? 'CONFIRMADA' : 'PENDIENTE');
  const profesional = profesionalElegido ?? (vistaTrabajador ? 'mias' : '');
  const [confirmacion, setConfirmacion] = useState<{ cita: Cita; accion: 'CANCELAR' | 'ATENDER' } | null>(null);
  const busquedaDiferida = useDebounce(busqueda, 300);

  // Activas en orden de llegada; el historial, de la más reciente a la más antigua.
  const citas = useCitas({
    pagina,
    porPagina: POR_PAGINA,
    direccion: pestana === 'HISTORIAL' ? 'desc' : 'asc',
    estado: pestana === 'HISTORIAL' ? historial : pestana,
    ...(busquedaDiferida.trim() ? { busqueda: busquedaDiferida.trim() } : {}),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
    ...(profesional === 'mias' ? { mias: true } : profesional ? { trabajadorId: Number(profesional) } : {}),
  });

  const cambiarFiltro = <T,>(asignar: (valor: T) => void) => (valor: T) => {
    asignar(valor);
    setPagina(1);
  };

  function alAccion(cita: Cita, accion: AccionTarjeta) {
    setEnlaceBloqueado(null);
    if (accion === 'CANCELAR' || accion === 'ATENDER') setConfirmacion({ cita, accion });
    else confirmar(cita);
  }

  // Confirma en un paso y abre WhatsApp.
  function confirmar(cita: Cita) {
    const ventana = abrirPestanaWhatsapp();
    gestion.mutate(
      { id: cita.id, accion: { accion: 'CONFIRMAR' } },
      {
        onSuccess: (actualizada) => {
          toast.exito('Cita confirmada');
          setEnlaceBloqueado(enviarWhatsapp(ventana, enlaceConfirmacionCliente(actualizada, negocio, horaEntrega)));
        },
        onError: (falla) => {
          ventana?.close();
          toast.error(extraerMensajeError(falla));
        },
      },
    );
  }

  function confirmarAccion() {
    if (!confirmacion) return;
    const { cita, accion } = confirmacion;
    // Al rechazar una solicitud pendiente se avisa al cliente por WhatsApp.
    const avisar = accion === 'CANCELAR' && cita.estado === 'PENDIENTE';
    const ventana = avisar ? abrirPestanaWhatsapp() : null;
    gestion.mutate(
      { id: cita.id, accion: { accion } },
      {
        onSuccess: () => {
          toast.exito(accion === 'CANCELAR' ? 'Cita cancelada' : 'Cita marcada como atendida');
          if (avisar) setEnlaceBloqueado(enviarWhatsapp(ventana, enlaceSinCupo(cita, negocio)));
        },
        onError: (falla) => {
          ventana?.close();
          toast.error(extraerMensajeError(falla));
        },
        onSettled: () => setConfirmacion(null),
      },
    );
  }

  function alternarMiDia(cerrar: boolean) {
    miDia.mutate(cerrar, {
      onSuccess: () =>
        toast.exito(cerrar ? 'Cerraste tu día: no recibirás reservas nuevas para hoy' : 'Iniciaste tu día: ya recibes reservas para hoy'),
      onError: (falla) => toast.error(extraerMensajeError(falla)),
    });
  }

  const tarjetasResumen = [
    { icono: Clock, etiqueta: 'Pendientes por confirmar', valor: resumen.data?.pendientes, accion: () => cambiarFiltro(setPestana)('PENDIENTE') },
    { icono: CalendarCheck, etiqueta: 'Para hoy', valor: resumen.data?.hoy, accion: () => {
      setDesde(hoyCalendario());
      setHasta(hoyCalendario());
      cambiarFiltro(setPestana)('CONFIRMADA');
    } },
    { icono: CalendarDays, etiqueta: 'Próximos 7 días', valor: resumen.data?.proximas, accion: null },
  ];

  const datos = citas.data;
  const hayFiltros = Boolean(busquedaDiferida.trim() || desde || hasta || (profesional && !vistaTrabajador));
  const opcionesProfesional = [
    { valor: '', etiqueta: 'Todo el equipo' },
    ...(soyTrabajador ? [{ valor: 'mias', etiqueta: 'Mis citas' }] : []),
    ...(equipo.data ?? []).map((trabajador) => ({ valor: String(trabajador.id), etiqueta: trabajador.nombrePublico })),
  ];

  return (
    <>
      <MetaPrivada titulo="Citas" />
      <EncabezadoPagina
        titulo="Citas"
        descripcion={
          vistaTrabajador ? 'Las reservas que tienes agendadas.' : 'Confirma las solicitudes y revisa las reservas del equipo.'
        }
        accion={
          <a href="/agendar" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
            <ExternalLink aria-hidden className="size-4" />
            Ver formulario público
          </a>
        }
      />

      {esAdmin && (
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
      )}

      {miPerfil && (
        <section
          aria-label="Mi día"
          className="mb-4 flex flex-col gap-3 rounded-tarjeta border border-borde bg-superficie p-4 shadow-suave sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-texto">
            <span className="block font-bold">{miPerfil.cerradoHoy ? 'Tu día está cerrado' : 'Estás recibiendo reservas hoy'}</span>
            <span className="text-texto-suave">
              {miPerfil.cerradoHoy
                ? 'No apareces para hoy en la agenda en línea. Las solicitudes ya recibidas siguen igual.'
                : 'Cierra el día cuando no puedas recibir más mascotas hoy.'}
            </span>
          </p>
          <Button
            variante={miPerfil.cerradoHoy ? 'primario' : 'secundario'}
            icono={
              miPerfil.cerradoHoy ? <DoorOpen aria-hidden className="size-4" /> : <DoorClosed aria-hidden className="size-4" />
            }
            cargando={miDia.isPending}
            onClick={() => alternarMiDia(!miPerfil.cerradoHoy)}
            className="w-full shrink-0 sm:w-auto"
          >
            {miPerfil.cerradoHoy ? 'Iniciar día' : 'Cerrar día'}
          </Button>
        </section>
      )}

      {enlaceBloqueado && (
        <Alert tono="info" titulo="El navegador bloqueó la ventana de WhatsApp" className="mb-4">
          <a
            href={enlaceBloqueado}
            target="_blank"
            rel="noreferrer"
            onClick={() => setEnlaceBloqueado(null)}
            className="inline-flex items-center gap-1.5 font-semibold text-marca-700 underline"
          >
            <MessageCircle aria-hidden className="size-4" />
            Abrir WhatsApp con el mensaje
          </a>
        </Alert>
      )}

      <div className="mb-4 flex flex-col gap-3">
        <div
          role="group"
          aria-label="Filtrar por estado"
          className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
        >
          {PESTANAS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              aria-pressed={pestana === opcion.valor}
              onClick={() => cambiarFiltro(setPestana)(opcion.valor)}
              className={cn(
                'h-10 rounded-full border px-2 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4',
                pestana === opcion.valor
                  ? 'border-marca-700 bg-marca-700 text-white'
                  : 'border-borde bg-superficie text-texto hover:border-marca-700 hover:text-marca-700',
              )}
            >
              <span className="sm:hidden">{opcion.corta}</span>
              <span className="hidden sm:inline">{opcion.etiqueta}</span>
              {esAdmin && opcion.valor === 'PENDIENTE' && (resumen.data?.pendientes ?? 0) > 0 && (
                <span className="ml-1 sm:ml-2 rounded-full bg-acento-500 px-1.5 text-xs text-white tabular-nums">
                  {resumen.data?.pendientes}
                </span>
              )}
            </button>
          ))}
        </div>
        {pestana === 'HISTORIAL' && (
          <div className="sm:max-w-xs">
            <ControlSegmentado
              etiqueta="Mostrar del historial"
              ocultarEtiqueta
              anchoCompleto
              opciones={[
                { valor: 'ATENDIDA', etiqueta: 'Atendidas' },
                { valor: 'CANCELADA', etiqueta: 'Canceladas' },
              ]}
              valor={historial}
              onCambiar={cambiarFiltro(setHistorial)}
            />
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-2 md:items-end xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <CampoBusqueda
            etiqueta="Buscar citas"
            placeholder="Nombre, WhatsApp, mascota o código"
            valor={busqueda}
            onCambiar={cambiarFiltro(setBusqueda)}
          />
          <Input etiqueta="Desde" type="date" value={desde} onChange={(e) => cambiarFiltro(setDesde)(e.target.value)} />
          <Input etiqueta="Hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => cambiarFiltro(setHasta)(e.target.value)} />
          <Select
            etiqueta="Profesional"
            value={profesional}
            onChange={(e) => cambiarFiltro(setProfesional)(e.target.value)}
            opciones={opcionesProfesional}
          />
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
        cargando={citas.isPending || definiendoVista}
        error={citas.isError ? extraerMensajeError(citas.error) : null}
        vacio={datos?.total === 0}
        textoCargando="Cargando citas"
        mensajeVacio={
          hayFiltros
            ? 'No hay citas con esos filtros.'
            : pestana === 'PENDIENTE'
              ? 'No hay solicitudes pendientes. ¡Todo al día!'
              : pestana === 'CONFIRMADA'
                ? vistaTrabajador
                  ? 'No tienes citas reservadas por ahora.'
                  : 'No hay citas reservadas por ahora.'
                : 'No hay citas en el historial.'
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
                    horaEntrega={horaEntrega}
                    puedeVerOrden={puedeVerOrden}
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
          ? `La cita de ${confirmacion.cita.nombreMascota} (${confirmacion.cita.codigo}) quedará cancelada. No se puede reabrir.${
              confirmacion.cita.estado === 'PENDIENTE' ? ' Se abrirá WhatsApp para avisar que no hay cupo.' : ''
            }`
          : `La cita de ${confirmacion?.cita.nombreMascota ?? ''} quedará como atendida.`}
      </ConfirmDialog>
    </>
  );
}
