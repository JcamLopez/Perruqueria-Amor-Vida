import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarHeart, Check, CheckCircle2, MessageCircle, RotateCcw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { useSolicitarCita } from '../../hooks/useCitas';
import { useTrabajadoresPublicos } from '../../hooks/useTrabajadores';
import { solicitudCitaSchema, type SolicitudCitaEntrada, type SolicitudCitaSalida } from '../../schemas/citas.schema';
import type { CitaCreada } from '../../types/citas.types';
import type { ItemPublico, PaquetePublico } from '../../types/publico.types';
import {
  DIAS_MAXIMOS_ANTICIPACION,
  diaNegocio,
  diaSemanaDe,
  ETIQUETA_TAMANO,
  formatearHora,
  horaNegocio,
  mensajeResumenSolicitud,
  textoCuando,
  textoItems,
  type SeleccionAgendar,
} from '../../utils/citas';
import { cn } from '../../utils/cn';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { formatearFechaCalendario } from '../../utils/fechas';
import { formatearCOP } from '../../utils/moneda';
import { enlaceWhatsapp } from '../../utils/whatsapp';
import { SelectorProfesional } from './AgendaProfesional';

const precioDe = (item: ItemPublico) => item.promocion?.precioPromocional ?? item.precio;

const CAMPOS_SERVIDOR = [
  'servicioIds',
  'paqueteId',
  'fechaSolicitada',
  'trabajadorId',
  'nombreMascota',
  'especie',
  'tamano',
  'nombreCliente',
  'telefono',
  'documentoCliente',
  'observaciones',
] as const;

const VALORES_INICIALES: SolicitudCitaEntrada = {
  modo: 'SERVICIOS',
  servicioIds: [],
  paqueteId: '',
  fechaSolicitada: '',
  trabajadorId: '',
  nombreMascota: '',
  especie: 'PERRO',
  tamano: 'PEQUENO',
  nombreCliente: '',
  telefono: '',
  documentoCliente: '',
  observaciones: '',
  sitioWeb: '',
};

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="mb-4 flex items-center gap-3 text-lg font-bold text-texto">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-marca-700 text-sm text-white tabular-nums">
          {numero}
        </span>
        {titulo}
      </legend>
      {children}
    </fieldset>
  );
}

// Opción seleccionable (servicio o paquete) con su precio de la página pública.
function OpcionItem({
  tipo,
  nombre,
  detalle,
  precio,
  precioAnterior,
  marcada,
  onCambiar,
  name,
}: {
  tipo: 'checkbox' | 'radio';
  nombre: string;
  detalle?: string;
  precio: number;
  precioAnterior: number | null;
  marcada: boolean;
  onCambiar: () => void;
  name: string;
}) {
  return (
    <label
      className={cn(
        'flex h-full min-w-0 cursor-pointer flex-col gap-2 rounded-control border bg-superficie p-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-acento-500',
        marcada ? 'border-marca-700 ring-1 ring-marca-700' : 'border-borde hover:border-marca-100',
      )}
    >
      <input type={tipo} name={name} checked={marcada} onChange={onCambiar} className="sr-only" />
      <span className="flex items-start gap-2">
        <span
          aria-hidden
          className={cn(
            'mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 transition-colors',
            tipo === 'radio' ? 'rounded-full' : 'rounded-md',
            marcada ? 'border-marca-700 bg-marca-700 text-white' : 'border-borde bg-superficie',
          )}
        >
          {marcada && <Check className="size-3" strokeWidth={3.5} />}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold break-words text-texto">{nombre}</span>
          {detalle && <span className="text-xs break-words text-texto-suave">{detalle}</span>}
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-baseline justify-end gap-x-2 text-sm tabular-nums">
        {precioAnterior !== null && <s className="text-xs text-texto-suave">{formatearCOP(precioAnterior)}</s>}
        <span className="font-bold text-marca-700">{formatearCOP(precio)}</span>
      </span>
    </label>
  );
}

function SolicitudEnviada({
  cita,
  whatsapp,
  onOtra,
}: {
  cita: CitaCreada;
  whatsapp: string | null;
  onOtra: () => void;
}) {
  return (
    <div
      role="status"
      className="motion-safe:animate-aparecer mx-auto flex max-w-xl flex-col items-center gap-5 rounded-tarjeta border border-borde bg-superficie p-6 text-center shadow-suave sm:p-8"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-exito-50 text-exito">
        <CheckCircle2 aria-hidden className="size-8" />
      </span>
      <div className="flex flex-col gap-2">
        <p className="text-2xl font-extrabold text-texto">¡Recibimos tu solicitud!</p>
        <p className="text-texto-suave">Tu cita queda confirmada cuando te respondamos por WhatsApp.</p>
      </div>
      <div className="flex w-full flex-col gap-1 rounded-control bg-acento-50 px-4 py-3">
        <span className="text-sm text-texto-suave">Código de tu solicitud</span>
        <span className="font-mono text-2xl font-bold tracking-wider text-marca-700">{cita.codigo}</span>
      </div>
      <dl className="grid w-full gap-3 text-left text-sm sm:grid-cols-2">
        <div>
          <dt className="text-texto-suave">Mascota</dt>
          <dd className="font-semibold break-words text-texto">{cita.nombreMascota}</dd>
        </div>
        <div>
          <dt className="text-texto-suave">Cuándo</dt>
          <dd className="font-semibold text-texto first-letter:uppercase">{textoCuando(cita)}</dd>
        </div>
        {cita.trabajador && (
          <div>
            <dt className="text-texto-suave">Te atiende</dt>
            <dd className="font-semibold break-words text-texto">{cita.trabajador.nombrePublico}</dd>
          </div>
        )}
        <div className="sm:col-span-2">
          <dt className="text-texto-suave">Servicios</dt>
          <dd className="font-semibold break-words text-texto">{textoItems(cita)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-texto-suave">Estimado</dt>
          <dd className="font-semibold text-texto tabular-nums">
            {formatearCOP(cita.estimado)}{' '}
            <span className="font-normal text-texto-suave">· El precio final se confirma al ver a tu mascota.</span>
          </dd>
        </div>
      </dl>
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        {whatsapp && (
          <a
            href={enlaceWhatsapp(whatsapp, mensajeResumenSolicitud(cita))}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-marca-700 px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-marca-800 sm:px-6 sm:text-base"
          >
            <MessageCircle aria-hidden className="size-5" />
            Enviar resumen por WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={onOtra}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-marca-100 px-6 font-semibold text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
        >
          <RotateCcw aria-hidden className="size-4" />
          Agendar otra cita
        </button>
      </div>
    </div>
  );
}

interface AgendarCitaProps {
  servicios: ItemPublico[];
  paquetes: PaquetePublico[];
  // Número del negocio (sin formato) para enviar el resumen.
  whatsapp: string | null;
  // "HH:mm" hasta la que se reserva para hoy; null = sin límite.
  horaLimiteHoy: string | null;
  // Ítem que llega en la URL; si ya no está publicado se ignora.
  seleccion: SeleccionAgendar | null;
}

function valoresIniciales(
  seleccion: SeleccionAgendar | null,
  servicios: ItemPublico[],
  paquetes: PaquetePublico[],
): SolicitudCitaEntrada {
  const soloPaquetes = servicios.length === 0;
  const base: SolicitudCitaEntrada = { ...VALORES_INICIALES, modo: soloPaquetes ? 'PAQUETE' : 'SERVICIOS' };
  if (seleccion?.tipo === 'PAQUETE' && paquetes.some((p) => p.id === seleccion.id)) {
    return { ...base, modo: 'PAQUETE', paqueteId: String(seleccion.id) };
  }
  if (seleccion?.tipo === 'SERVICIO' && servicios.some((s) => s.id === seleccion.id)) {
    return { ...base, servicioIds: [seleccion.id] };
  }
  return base;
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-texto-suave">{etiqueta}</dt>
      <dd className="min-w-0 text-right font-semibold break-words text-texto">{children}</dd>
    </div>
  );
}

export function AgendarCita({ servicios, paquetes, whatsapp, horaLimiteHoy, seleccion }: AgendarCitaProps) {
  const solicitud = useSolicitarCita();
  const equipo = useTrabajadoresPublicos();
  const trabajadores = equipo.data ?? [];
  const [creada, setCreada] = useState<CitaCreada | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SolicitudCitaEntrada, unknown, SolicitudCitaSalida>({
    resolver: zodResolver(solicitudCitaSchema),
    defaultValues: valoresIniciales(seleccion, servicios, paquetes),
  });

  const modo = useWatch({ control, name: 'modo' });
  const servicioIds = useWatch({ control, name: 'servicioIds' });
  const paqueteId = useWatch({ control, name: 'paqueteId' });
  const fecha = useWatch({ control, name: 'fechaSolicitada' });
  const observaciones = useWatch({ control, name: 'observaciones' });
  const nombreMascota = useWatch({ control, name: 'nombreMascota' });
  const trabajadorId = useWatch({ control, name: 'trabajadorId' });

  const hoy = diaNegocio();
  const maximo = diaNegocio(new Date(Date.now() + DIAS_MAXIMOS_ANTICIPACION * 86_400_000));
  const elegidos = modo === 'SERVICIOS' ? servicios.filter((s) => servicioIds.includes(s.id)) : [];
  const paquete = modo === 'PAQUETE' ? paquetes.find((p) => String(p.id) === paqueteId) : undefined;
  const estimado = paquete ? precioDe(paquete) : elegidos.reduce((suma, s) => suma + precioDe(s), 0);
  const hayEleccion = Boolean(paquete) || elegidos.length > 0;

  const profesional = trabajadores.find((trabajador) => String(trabajador.id) === trabajadorId) ?? null;
  // Avisos antes de enviar (el servidor vuelve a validarlo todo).
  const esHoy = fecha === hoy;
  const diaElegido = fecha >= hoy && fecha <= maximo ? diaSemanaDe(fecha) : null;
  const recibe = (trabajador: (typeof trabajadores)[number], dia: number) =>
    trabajador.diasAtencion.includes(dia) && !(esHoy && trabajador.cerradoHoy);
  let avisoDia: string | null = null;
  if (esHoy && horaLimiteHoy && horaNegocio() >= horaLimiteHoy) {
    avisoDia = `Las reservas para hoy se reciben hasta las ${formatearHora(horaLimiteHoy)} Elige otro día.`;
  } else if (diaElegido !== null && trabajadores.length > 0) {
    if (profesional && !recibe(profesional, diaElegido)) {
      avisoDia = `${profesional.nombrePublico} no recibe reservas ese día. Elige otra fecha o "Cualquier profesional disponible".`;
    } else if (!trabajadores.some((trabajador) => recibe(trabajador, diaElegido))) {
      avisoDia = 'Ese día ya no recibimos reservas. Elige otra fecha.';
    }
  }

  const enviar = handleSubmit(async (datos) => {
    try {
      const respuesta = await solicitud.mutateAsync(datos);
      setCreada(respuesta);
      reset(VALORES_INICIALES);
      window.scrollTo({ top: 0 });
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS_SERVIDOR, setError);
    }
  });

  if (creada) {
    return <SolicitudEnviada cita={creada} whatsapp={whatsapp} onOtra={() => setCreada(null)} />;
  }

  const tarjeta = 'rounded-tarjeta border border-borde bg-superficie p-5 shadow-suave sm:p-6';

  return (
    <form onSubmit={enviar} noValidate className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
        <div className={tarjeta}>
          <Paso numero={1} titulo="¿Qué necesita tu mascota?">
            {servicios.length > 0 && paquetes.length > 0 && (
              <Controller
                control={control}
                name="modo"
                render={({ field }) => (
                  <ControlSegmentado
                    etiqueta="Tipo de atención"
                    ocultarEtiqueta
                    anchoCompleto
                    opciones={[
                      { valor: 'SERVICIOS', etiqueta: 'Servicios' },
                      { valor: 'PAQUETE', etiqueta: 'Un paquete' },
                    ]}
                    valor={field.value}
                    onCambiar={field.onChange}
                  />
                )}
              />
            )}
            {(modo === 'SERVICIOS' || paquetes.length === 0) && servicios.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Servicios">
                <p className="text-sm text-texto-suave sm:col-span-2">Puedes elegir varios.</p>
                {servicios.map((servicio) => {
                  const marcada = servicioIds.includes(servicio.id);
                  return (
                    <OpcionItem
                      key={servicio.id}
                      tipo="checkbox"
                      name="servicios"
                      nombre={servicio.nombre}
                      precio={precioDe(servicio)}
                      precioAnterior={servicio.promocion?.precioPromocional != null ? servicio.precio : null}
                      marcada={marcada}
                      onCambiar={() =>
                        setValue(
                          'servicioIds',
                          marcada ? servicioIds.filter((id) => id !== servicio.id) : [...servicioIds, servicio.id],
                          { shouldValidate: Boolean(errors.servicioIds) },
                        )
                      }
                    />
                  );
                })}
                {errors.servicioIds?.message && (
                  <p role="alert" className="text-sm text-peligro sm:col-span-2">
                    {errors.servicioIds.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Paquetes">
                {paquetes.map((item) => (
                  <OpcionItem
                    key={item.id}
                    tipo="radio"
                    name="paquete"
                    nombre={item.nombre}
                    detalle={item.servicios.length > 0 ? `Incluye ${item.servicios.join(', ')}` : undefined}
                    precio={precioDe(item)}
                    precioAnterior={item.promocion?.precioPromocional != null ? item.precio : null}
                    marcada={paqueteId === String(item.id)}
                    onCambiar={() => setValue('paqueteId', String(item.id), { shouldValidate: true })}
                  />
                ))}
                {errors.paqueteId?.message && (
                  <p role="alert" className="text-sm text-peligro sm:col-span-2">
                    {errors.paqueteId.message}
                  </p>
                )}
              </div>
            )}
          </Paso>
        </div>
        <div className={tarjeta}>
          <Paso numero={2} titulo={trabajadores.length > 0 ? '¿Con quién y cuándo?' : '¿Qué día te queda bien?'}>
            {trabajadores.length > 0 && (
              <>
                <SelectorProfesional
                  trabajadores={trabajadores}
                  valor={trabajadorId}
                  onCambiar={(valor) => setValue('trabajadorId', valor)}
                />
                {errors.trabajadorId?.message && (
                  <p role="alert" className="text-sm text-peligro">
                    {errors.trabajadorId.message}
                  </p>
                )}
              </>
            )}
            <div className="sm:max-w-xs">
              <Input
                etiqueta="Fecha"
                type="date"
                min={hoy}
                max={maximo}
                error={errors.fechaSolicitada?.message}
                ayuda={`Hasta ${DIAS_MAXIMOS_ANTICIPACION} días de anticipación.`}
                {...register('fechaSolicitada')}
              />
            </div>
            {avisoDia && (
              <p role="status" className="rounded-control bg-acento-50 px-4 py-3 text-sm text-texto">
                {avisoDia}
              </p>
            )}
          </Paso>
        </div>
        <div className={tarjeta}>
          <Paso numero={3} titulo="Cuéntanos de tu mascota y de ti">
            <div className="grid items-start gap-4 sm:grid-cols-2">
            <Input
              etiqueta="Nombre de tu mascota"
              autoComplete="off"
              error={errors.nombreMascota?.message}
              {...register('nombreMascota')}
            />
            <Input
              etiqueta="Tu nombre"
              autoComplete="name"
              error={errors.nombreCliente?.message}
              {...register('nombreCliente')}
            />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={control}
                name="especie"
                render={({ field }) => (
                  <ControlSegmentado
                    etiqueta="Es un"
                    anchoCompleto
                    opciones={[
                      { valor: 'PERRO', etiqueta: 'Perro' },
                      { valor: 'GATO', etiqueta: 'Gato' },
                    ]}
                    valor={field.value}
                    onCambiar={field.onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="tamano"
                render={({ field }) => (
                  <ControlSegmentado
                    etiqueta="Tamaño"
                    anchoCompleto
                    opciones={(['PEQUENO', 'MEDIANO', 'GRANDE'] as const).map((valor) => ({
                      valor,
                      etiqueta: ETIQUETA_TAMANO[valor],
                    }))}
                    valor={field.value}
                    onCambiar={field.onChange}
                  />
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                etiqueta="Tu WhatsApp"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="300 123 4567"
                error={errors.telefono?.message}
                {...register('telefono')}
              />
              <Input
                etiqueta="Documento (opcional)"
                inputMode="numeric"
                autoComplete="off"
                error={errors.documentoCliente?.message}
                ayuda="Para sumar a tus premios."
                {...register('documentoCliente')}
              />
            </div>
            <Textarea
              etiqueta="Algo que debamos saber (opcional)"
              rows={3}
              maxLength={500}
              longitudActual={observaciones.length}
              placeholder="Ej.: se pone nervioso con el secador"
              error={errors.observaciones?.message}
              {...register('observaciones')}
            />
            {/* Trampa para bots: invisible para personas y lectores de pantalla. */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Sitio web
                <input type="text" tabIndex={-1} autoComplete="off" {...register('sitioWeb')} />
              </label>
            </div>
          </Paso>
        </div>
      </div>

      <aside aria-labelledby="resumen-titulo" className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
        <div className={cn(tarjeta, 'flex flex-col gap-4')}>
          <h2 id="resumen-titulo" className="flex items-center gap-2 text-lg font-bold text-texto">
            <CalendarHeart aria-hidden className="size-5 text-acento-500" />
            Resumen de tu cita
          </h2>
          <span aria-hidden className="costura w-16" />
          {hayEleccion ? (
            <ul className="flex flex-col gap-2 text-sm">
              {(paquete ? [paquete] : elegidos).map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4">
                  <span className="min-w-0 break-words text-texto">
                    {paquete ? `Paquete ${item.nombre}` : item.nombre}
                  </span>
                  <span className="shrink-0 font-semibold text-texto tabular-nums">{formatearCOP(precioDe(item))}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-texto-suave">Aún no has elegido servicios ni paquete.</p>
          )}
          <dl className="flex flex-col gap-2 border-t border-borde pt-4 text-sm">
            <Dato etiqueta="Fecha">
              {fecha ? formatearFechaCalendario(fecha) : <span className="font-normal text-texto-suave">Por elegir</span>}
            </Dato>
            {trabajadores.length > 0 && (
              <Dato etiqueta="Profesional">{profesional?.nombrePublico ?? 'El que esté disponible'}</Dato>
            )}
            <Dato etiqueta="Mascota">
              {nombreMascota.trim() || <span className="font-normal text-texto-suave">Por escribir</span>}
            </Dato>
          </dl>
          <div className="flex flex-wrap items-end justify-between gap-2 border-t border-borde pt-4" aria-live="polite">
            <span className="text-sm text-texto-suave">Total estimado</span>
            <span className="text-2xl font-extrabold text-marca-700 tabular-nums">
              {hayEleccion ? formatearCOP(estimado) : '—'}
            </span>
          </div>
          <p className="text-sm text-texto-suave">Precio referencial: el final se confirma al ver a tu mascota.</p>
          <p className="rounded-control bg-acento-50 px-3 py-2 text-sm text-texto">
            Envías una solicitud: tu cita queda confirmada cuando te respondamos por WhatsApp.
          </p>
          {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
          <Button type="submit" anchoCompleto cargando={isSubmitting} className="h-12 rounded-full text-base">
            Solicitar cita
          </Button>
          <p className="text-center text-xs text-texto-suave">Usamos tus datos solo para gestionar esta cita.</p>
        </div>
      </aside>
    </form>
  );
}
