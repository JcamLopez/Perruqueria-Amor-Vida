import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { IconoFacebook, IconoInstagram, IconoTiktok } from '../../components/IconosMarca';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Alert } from '../../components/ui/Alert';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { useActualizarNegocio, useNegocio } from '../../hooks/useNegocio';
import { useToast } from '../../hooks/useToast';
import { negocioSchema, type NegocioFormularioEntrada, type NegocioFormularioSalida } from '../../schemas/negocio.schema';
import { extraerMensajeError } from '../../services/api';
import type { Negocio } from '../../types/negocio.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { enlaceWhatsapp, MENSAJE_WHATSAPP, normalizarWhatsapp } from '../../utils/whatsapp';

const CAMPOS = [
  'nombreComercial',
  'descripcionSeo',
  'direccion',
  'ciudad',
  'barrio',
  'telefono',
  'whatsapp',
  'horarios',
  'urlGoogleMaps',
  'instagramUrl',
  'facebookUrl',
  'tiktokUrl',
  'horaLimiteReservaHoy',
  'horaLimiteEntregaMascota',
] as const;

function aFormulario(negocio: Negocio): NegocioFormularioEntrada {
  return Object.fromEntries(CAMPOS.map((campo) => [campo, negocio[campo] ?? ''])) as NegocioFormularioEntrada;
}

function FormularioNegocio({ negocio }: { negocio: Negocio }) {
  const toast = useToast();
  const actualizar = useActualizarNegocio();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NegocioFormularioEntrada, unknown, NegocioFormularioSalida>({
    resolver: zodResolver(negocioSchema),
    defaultValues: aFormulario(negocio),
  });

  // Tras guardar, el servidor devuelve los valores normalizados (p. ej. el WhatsApp con indicativo).
  useEffect(() => reset(aFormulario(negocio)), [negocio, reset]);

  const whatsapp = normalizarWhatsapp(watch('whatsapp'));
  const descripcion = watch('descripcionSeo');

  const enviar = handleSubmit(async (datos) => {
    try {
      await actualizar.mutateAsync(datos);
      toast.exito('Datos del negocio guardados');
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
      <Card className="flex flex-col gap-4 p-5">
        <h2 className="text-base font-bold text-texto">Identidad</h2>
        <Input etiqueta="Nombre comercial" maxLength={120} error={errors.nombreComercial?.message} {...register('nombreComercial')} />
        <Textarea
          etiqueta="Descripción corta"
          rows={3}
          maxLength={500}
          longitudActual={descripcion.length}
          error={errors.descripcionSeo?.message}
          ayuda="Se muestra en la página pública y en los resultados de Google."
          {...register('descripcionSeo')}
        />
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <h2 className="text-base font-bold text-texto">Contacto</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            etiqueta="WhatsApp"
            inputMode="tel"
            placeholder="300 123 4567"
            error={errors.whatsapp?.message}
            ayuda="Celular de 10 dígitos o con indicativo de país."
            {...register('whatsapp')}
          />
          <Input etiqueta="Teléfono" inputMode="tel" error={errors.telefono?.message} {...register('telefono')} />
        </div>
        <div className="flex flex-col items-start gap-2 rounded-control border border-borde bg-fondo p-3">
          <p className="text-sm font-medium text-texto">Vista previa del botón de WhatsApp</p>
          {whatsapp ? (
            <>
              <p className="text-xs break-all text-texto-suave">{enlaceWhatsapp(whatsapp)}</p>
              <a
                href={enlaceWhatsapp(whatsapp, MENSAJE_WHATSAPP)}
                target="_blank"
                rel="noreferrer"
                className={clasesBoton('secundario', 'sm')}
              >
                <MessageCircle aria-hidden className="size-4" />
                Probar enlace
              </a>
            </>
          ) : (
            <p className="text-xs text-texto-suave">Escribe un número válido para ver el enlace.</p>
          )}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <h2 className="text-base font-bold text-texto">Ubicación y horarios</h2>
        <Input etiqueta="Dirección" maxLength={200} error={errors.direccion?.message} {...register('direccion')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input etiqueta="Barrio" maxLength={100} error={errors.barrio?.message} {...register('barrio')} />
          <Input etiqueta="Ciudad" maxLength={100} error={errors.ciudad?.message} {...register('ciudad')} />
        </div>
        <Textarea
          etiqueta="Horarios de atención"
          rows={3}
          maxLength={255}
          longitudActual={watch('horarios').length}
          error={errors.horarios?.message}
          ayuda="Texto libre. Puedes usar una línea por cada grupo de días."
          {...register('horarios')}
        />
        <Input
          etiqueta="Enlace de Google Maps"
          type="url"
          placeholder="https://maps.app.goo.gl/…"
          maxLength={255}
          error={errors.urlGoogleMaps?.message}
          {...register('urlGoogleMaps')}
        />
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div>
          <h2 className="text-base font-bold text-texto">Reservas en línea (opcional)</h2>
          <p className="mt-1 text-sm text-texto-suave">Hora de Colombia. Déjalas vacías si no quieres límite.</p>
        </div>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Input
            etiqueta="Reservas para hoy hasta"
            type="time"
            error={errors.horaLimiteReservaHoy?.message}
            ayuda="Después de esta hora solo se puede reservar para otro día."
            {...register('horaLimiteReservaHoy')}
          />
          <Input
            etiqueta="Recibir la mascota antes de"
            type="time"
            error={errors.horaLimiteEntregaMascota?.message}
            ayuda="Se incluye en el WhatsApp de confirmación."
            {...register('horaLimiteEntregaMascota')}
          />
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div>
          <h2 className="text-base font-bold text-texto">Redes sociales (opcional)</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Solo se muestran en la página pública las redes que tengan enlace.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex items-start gap-3">
            <IconoInstagram className="mt-8 size-5 shrink-0 text-marca-700" />
            <div className="min-w-0 flex-1">
              <Input
                etiqueta="Instagram"
                type="url"
                placeholder="https://instagram.com/tu-cuenta"
                maxLength={255}
                error={errors.instagramUrl?.message}
                {...register('instagramUrl')}
              />
            </div>
          </div>
          <div className="flex items-start gap-3">
            <IconoFacebook className="mt-8 size-5 shrink-0 text-marca-700" />
            <div className="min-w-0 flex-1">
              <Input
                etiqueta="Facebook"
                type="url"
                placeholder="https://facebook.com/tu-pagina"
                maxLength={255}
                error={errors.facebookUrl?.message}
                {...register('facebookUrl')}
              />
            </div>
          </div>
          <div className="flex items-start gap-3">
            <IconoTiktok className="mt-8 size-5 shrink-0 text-marca-700" />
            <div className="min-w-0 flex-1">
              <Input
                etiqueta="TikTok"
                type="url"
                placeholder="https://tiktok.com/@tu-cuenta"
                maxLength={255}
                error={errors.tiktokUrl?.message}
                {...register('tiktokUrl')}
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <a href="/" target="_blank" rel="noreferrer" className={clasesBoton('secundario')}>
          <ExternalLink aria-hidden className="size-4" />
          Ver página pública
        </a>
        <Button type="submit" cargando={isSubmitting} disabled={!isDirty}>
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

export function DatosNegocioPage() {
  const negocio = useNegocio();

  return (
    <>
      <MetaPrivada titulo="Datos del negocio" />
      <EncabezadoPagina titulo="Datos del negocio" descripcion="La información de contacto que ven tus clientes en la página pública." />
      <EstadoConsulta
        cargando={negocio.isPending}
        error={negocio.isError ? extraerMensajeError(negocio.error) : null}
        vacio={false}
        textoCargando="Cargando datos"
        mensajeVacio={null}
        onReintentar={() => void negocio.refetch()}
      >
        {negocio.data && <FormularioNegocio negocio={negocio.data} />}
      </EstadoConsulta>
    </>
  );
}
