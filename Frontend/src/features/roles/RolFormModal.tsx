import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { usePermisosAgrupados } from '../../hooks/usePermisos';
import { useActualizarRol, useCrearRol } from '../../hooks/useRoles';
import { useToast } from '../../hooks/useToast';
import { rolSchema, type RolFormulario } from '../../schemas/roles.schema';
import { extraerCodigoError, extraerDetallesError, extraerMensajeError } from '../../services/api';
import type { Rol } from '../../types/roles.types';
import { SelectorPermisos } from './SelectorPermisos';

interface RolFormModalProps {
  abierto: boolean;
  // null = crear rol nuevo.
  rol: Rol | null;
  onCerrar: () => void;
}

const CAMPOS_FORMULARIO = ['nombre', 'descripcion', 'permisoIds'] as const;

function esCampoFormulario(campo: string): campo is (typeof CAMPOS_FORMULARIO)[number] {
  return (CAMPOS_FORMULARIO as readonly string[]).includes(campo);
}

export function RolFormModal({ abierto, rol, onCerrar }: RolFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const permisos = usePermisosAgrupados();
  const crear = useCrearRol();
  const actualizar = useActualizarRol();
  const esSistema = rol?.esSistema ?? false;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RolFormulario>({
    resolver: zodResolver(rolSchema),
    defaultValues: { nombre: '', descripcion: '', permisoIds: [] },
  });

  useEffect(() => {
    if (abierto) {
      reset({
        nombre: rol?.nombre ?? '',
        descripcion: rol?.descripcion ?? '',
        permisoIds: rol?.permisos.map((permiso) => permiso.id) ?? [],
      });
    }
  }, [abierto, rol, reset]);

  const enviar = handleSubmit(async (datos) => {
    const descripcion = datos.descripcion.length > 0 ? datos.descripcion : null;
    try {
      if (rol) {
        // El rol de sistema conserva todos sus permisos: solo se envían nombre y descripción.
        const cambios = esSistema
          ? { nombre: datos.nombre, descripcion }
          : { nombre: datos.nombre, descripcion, permisoIds: datos.permisoIds };
        await actualizar.mutateAsync({ id: rol.id, datos: cambios });
        toast.exito('Cambios del rol guardados');
      } else {
        await crear.mutateAsync({ nombre: datos.nombre, descripcion, permisoIds: datos.permisoIds });
        toast.exito('Rol creado');
      }
      onCerrar();
    } catch (error: unknown) {
      if (extraerCodigoError(error) === 'REGISTRO_DUPLICADO') {
        setError('nombre', { message: 'Ya existe un rol con ese nombre' });
        return;
      }
      const detalles = extraerDetallesError(error);
      const conCampo = detalles.filter((detalle) => esCampoFormulario(detalle.campo));
      conCampo.forEach((detalle) => {
        if (esCampoFormulario(detalle.campo)) setError(detalle.campo, { message: detalle.mensaje });
      });
      if (conCampo.length === 0) {
        setError('root', { message: extraerMensajeError(error) });
      }
    }
  });

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={rol ? `Editar rol: ${rol.nombre}` : 'Crear rol'}
      descripcion="Marca lo que este rol puede hacer en el panel. Los cambios aplican de inmediato a todas las personas con este rol."
      tamano="lg"
      bloqueado={isSubmitting}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {rol ? 'Guardar cambios' : 'Crear rol'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input etiqueta="Nombre del rol" placeholder="Ej.: Cajero" error={errors.nombre?.message} {...register('nombre')} />
          <Input
            etiqueta="Descripción (opcional)"
            placeholder="Ej.: Atiende caja y entrega premios"
            error={errors.descripcion?.message}
            {...register('descripcion')}
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-base font-semibold text-texto">Permisos</h3>
            {errors.permisoIds?.message && <p className="text-xs text-peligro">{errors.permisoIds.message}</p>}
          </div>

          {esSistema && (
            <Alert tono="info" titulo="Rol del sistema">
              Conserva todos los permisos para que el negocio nunca pierda el acceso administrativo. Solo puedes
              cambiar su nombre y descripción.
            </Alert>
          )}

          {permisos.isPending ? (
            <div className="flex items-center gap-2 py-6 text-texto-suave">
              <Spinner tamano="sm" /> Cargando permisos…
            </div>
          ) : permisos.isError ? (
            <Alert tono="error">{extraerMensajeError(permisos.error)}</Alert>
          ) : (
            <Controller
              control={control}
              name="permisoIds"
              render={({ field }) => (
                <SelectorPermisos
                  grupos={permisos.grupos}
                  seleccionados={field.value}
                  onCambiar={field.onChange}
                  deshabilitado={esSistema || isSubmitting}
                />
              )}
            />
          )}
        </div>
      </form>
    </Modal>
  );
}
