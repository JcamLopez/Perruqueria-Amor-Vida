import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { GestorImagenPublica } from '../../components/GestorImagenPublica';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select, type OpcionSelect } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import {
  useActualizarTrabajador,
  useCrearTrabajador,
  useEliminarFotoTrabajador,
  useSubirFotoTrabajador,
  useUsuariosSinPerfil,
  useVincularTrabajador,
} from '../../hooks/useTrabajadores';
import { useToast } from '../../hooks/useToast';
import {
  extraerCuenta,
  extraerPerfil,
  trabajadorFormSchema,
  type TrabajadorFormulario,
} from '../../schemas/trabajadores.schema';
import type { Trabajador } from '../../types/trabajadores.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';

const CAMPOS = [
  'nombreCompleto',
  'correo',
  'rolId',
  'password',
  'usuarioId',
  'documento',
  'telefono',
  'nombrePublico',
  'especialidad',
  'descripcion',
] as const;

const VACIO: TrabajadorFormulario = {
  modo: 'NUEVO',
  nombreCompleto: '',
  correo: '',
  rolId: undefined,
  password: '',
  confirmarPassword: '',
  usuarioId: '',
  documento: '',
  telefono: '',
  nombrePublico: '',
  especialidad: '',
  descripcion: '',
  atiendeCitas: true,
};

function valoresDe(trabajador: Trabajador): TrabajadorFormulario {
  return {
    ...VACIO,
    modo: 'EDITAR',
    nombreCompleto: trabajador.usuario.nombreCompleto,
    correo: trabajador.usuario.correo,
    rolId: trabajador.usuario.rol.id,
    documento: trabajador.documento,
    telefono: trabajador.telefono,
    nombrePublico: trabajador.nombrePublico,
    especialidad: trabajador.especialidad ?? '',
    descripcion: trabajador.descripcion ?? '',
    atiendeCitas: trabajador.atiendeCitas,
  };
}

interface TrabajadorFormModalProps {
  abierto: boolean;
  // null = agregar; un trabajador = editarlo.
  trabajador: Trabajador | null;
  opcionesRol: OpcionSelect[];
  avisoRoles?: string;
  onCerrar: () => void;
  // Tras crear, para seguir con el horario.
  onCreado: (trabajador: Trabajador) => void;
}

export function TrabajadorFormModal({ abierto, trabajador, opcionesRol, avisoRoles, onCerrar, onCreado }: TrabajadorFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearTrabajador();
  const vincular = useVincularTrabajador();
  const actualizar = useActualizarTrabajador();
  const subirFoto = useSubirFotoTrabajador();
  const quitarFoto = useEliminarFotoTrabajador();
  const editando = trabajador !== null;
  const usuariosLibres = useUsuariosSinPerfil(abierto && !editando);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TrabajadorFormulario>({ resolver: zodResolver(trabajadorFormSchema), defaultValues: VACIO });

  useEffect(() => {
    if (abierto) reset(trabajador ? valoresDe(trabajador) : VACIO);
  }, [abierto, trabajador, reset]);

  const modo = useWatch({ control, name: 'modo' });
  const descripcion = useWatch({ control, name: 'descripcion' });
  const usuarioId = useWatch({ control, name: 'usuarioId' });

  // Al elegir un usuario existente se sugiere su primer nombre como nombre visible.
  useEffect(() => {
    if (modo !== 'VINCULAR' || !usuarioId) return;
    const usuario = usuariosLibres.data?.find((item) => String(item.id) === usuarioId);
    if (usuario) setValue('nombrePublico', usuario.nombreCompleto.split(' ')[0] ?? '');
  }, [modo, usuarioId, usuariosLibres.data, setValue]);

  const enviar = handleSubmit(async (datos) => {
    try {
      const perfil = extraerPerfil(datos);
      if (trabajador) {
        await actualizar.mutateAsync({ id: trabajador.id, datos: { ...extraerCuenta(datos), ...perfil } });
        toast.exito('Trabajador actualizado');
        onCerrar();
        return;
      }
      const creado =
        datos.modo === 'VINCULAR'
          ? await vincular.mutateAsync({ usuarioId: Number(datos.usuarioId), ...perfil, horarios: [] })
          : await crear.mutateAsync({ ...extraerCuenta(datos), password: datos.password, ...perfil, horarios: [] });
      toast.exito(`${creado.nombrePublico} ya hace parte del equipo. Ahora define su horario.`);
      onCreado(creado);
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  const opcionesUsuario = (usuariosLibres.data ?? []).map((usuario) => ({
    valor: String(usuario.id),
    etiqueta: `${usuario.nombreCompleto} · ${usuario.correo}`,
  }));

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={editando ? 'Editar trabajador' : 'Agregar trabajador'}
      descripcion={
        editando
          ? trabajador.usuario.nombreCompleto
          : 'Crea su cuenta de acceso al panel y su perfil para la agenda en línea.'
      }
      tamano="lg"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {editando ? 'Guardar cambios' : 'Agregar al equipo'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-6">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}

        <section className="flex flex-col gap-4">
          <h3 className="font-bold text-texto">Cuenta de acceso</h3>
          {!editando && (
            <Controller
              control={control}
              name="modo"
              render={({ field }) => (
                <ControlSegmentado
                  etiqueta="Cuenta"
                  ocultarEtiqueta
                  anchoCompleto
                  opciones={[
                    { valor: 'NUEVO', etiqueta: 'Cuenta nueva' },
                    { valor: 'VINCULAR', etiqueta: 'Usuario existente' },
                  ]}
                  valor={field.value === 'VINCULAR' ? 'VINCULAR' : 'NUEVO'}
                  onCambiar={field.onChange}
                />
              )}
            />
          )}
          {modo === 'VINCULAR' ? (
            <Select
              etiqueta="Usuario"
              placeholder={usuariosLibres.isPending ? 'Cargando usuarios…' : 'Selecciona un usuario'}
              opciones={opcionesUsuario}
              error={errors.usuarioId?.message}
              ayuda={
                usuariosLibres.data?.length === 0
                  ? 'Todos los usuarios activos ya son trabajadores.'
                  : 'Conserva su correo, contraseña y rol actuales.'
              }
              {...register('usuarioId')}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input etiqueta="Nombre completo" autoComplete="off" error={errors.nombreCompleto?.message} {...register('nombreCompleto')} />
              <Input etiqueta="Correo (usuario)" type="email" autoComplete="off" error={errors.correo?.message} {...register('correo')} />
              <Select
                etiqueta="Rol"
                placeholder="Selecciona un rol"
                opciones={opcionesRol}
                error={errors.rolId?.message ?? avisoRoles}
                ayuda="Define qué puede hacer en el panel."
                {...register('rolId', { setValueAs: (valor: string) => (valor === '' ? undefined : Number(valor)) })}
              />
              {modo === 'NUEVO' && (
                <>
                  <Input
                    etiqueta="Contraseña"
                    type="password"
                    autoComplete="new-password"
                    error={errors.password?.message}
                    ayuda="Mínimo 8 caracteres. Se guarda cifrada."
                    {...register('password')}
                  />
                  <Input
                    etiqueta="Confirmar contraseña"
                    type="password"
                    autoComplete="new-password"
                    error={errors.confirmarPassword?.message}
                    {...register('confirmarPassword')}
                  />
                </>
              )}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-4 border-t border-borde pt-5">
          <h3 className="font-bold text-texto">Datos privados</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input etiqueta="Documento" inputMode="numeric" autoComplete="off" error={errors.documento?.message} {...register('documento')} />
            <Input
              etiqueta="Teléfono"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="300 123 4567"
              error={errors.telefono?.message}
              {...register('telefono')}
            />
          </div>
          <p className="text-sm text-texto-suave">Solo los ve el equipo del panel; nunca aparecen en la página pública.</p>
        </section>

        <section className="flex flex-col gap-4 border-t border-borde pt-5">
          <h3 className="font-bold text-texto">Perfil público</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              etiqueta="Nombre visible"
              autoComplete="off"
              maxLength={60}
              placeholder="Camila"
              error={errors.nombrePublico?.message}
              ayuda="Así lo verán los clientes al agendar."
              {...register('nombrePublico')}
            />
            <Input
              etiqueta="Especialidad (opcional)"
              autoComplete="off"
              maxLength={100}
              placeholder="Razas pequeñas y gatos"
              error={errors.especialidad?.message}
              {...register('especialidad')}
            />
          </div>
          <Textarea
            etiqueta="Descripción corta (opcional)"
            rows={2}
            maxLength={300}
            longitudActual={descripcion.length}
            error={errors.descripcion?.message}
            {...register('descripcion')}
          />
          <Controller
            control={control}
            name="atiendeCitas"
            render={({ field }) => (
              <Switch
                etiqueta="Atiende citas"
                descripcion="Aparece en /agendar y se le pueden asignar citas."
                activado={field.value}
                onCambiar={field.onChange}
              />
            )}
          />
          {trabajador ? (
            <GestorImagenPublica
              etiqueta="Foto"
              ayuda="JPG, PNG o WEBP hasta 5 MB. Se muestra en la página pública."
              imagenUrl={trabajador.fotoUrl}
              claseVista="aspect-square max-w-40"
              onSubir={(archivo, alProgresar) => subirFoto.mutateAsync({ id: trabajador.id, archivo, alProgresar })}
              onQuitar={() => quitarFoto.mutateAsync(trabajador.id)}
            />
          ) : (
            <p className="text-sm text-texto-suave">Podrás subir su foto después de agregarlo.</p>
          )}
        </section>
      </form>
    </Modal>
  );
}
