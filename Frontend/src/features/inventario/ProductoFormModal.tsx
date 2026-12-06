import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { SeccionImagenCatalogo, type ImagenFormulario } from '../../components/SeccionImagenCatalogo';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { useTodasLasCategorias } from '../../hooks/useCategorias';
import {
  useActualizarProducto,
  useCrearProducto,
  useEliminarImagenProducto,
  useSubirImagenProducto,
} from '../../hooks/useProductos';
import { useToast } from '../../hooks/useToast';
import {
  productoSchema,
  type ProductoFormularioEntrada,
  type ProductoFormularioSalida,
} from '../../schemas/inventario.schema';
import { extraerCodigoError, extraerMensajeError } from '../../services/api';
import type { Producto } from '../../types/inventario.types';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { ayudaPrecio } from '../../utils/moneda';

const CAMPOS = [
  'nombre',
  'categoriaId',
  'descripcion',
  'precioVenta',
  'stockActual',
  'stockMinimo',
  'fechaVencimiento',
  'activo',
  'visiblePublico',
] as const;

const VACIO: ProductoFormularioEntrada = {
  nombre: '',
  categoriaId: '',
  descripcion: '',
  precioVenta: '',
  stockActual: '0',
  stockMinimo: '5',
  fechaVencimiento: '',
  activo: true,
  visiblePublico: true,
};

const LONGITUD_DESCRIPCION = 1000;

function valoresDe(producto: Producto): ProductoFormularioEntrada {
  return {
    nombre: producto.nombre,
    categoriaId: String(producto.categoriaId),
    descripcion: producto.descripcion ?? '',
    precioVenta: String(producto.precioVenta),
    stockActual: String(producto.stockActual),
    stockMinimo: String(producto.stockMinimo),
    fechaVencimiento: producto.fechaVencimiento ?? '',
    activo: producto.activo,
    visiblePublico: producto.visiblePublico,
  };
}

function imagenInicial(producto: Producto | null): ImagenFormulario {
  return producto?.imagenUrl ? { tipo: 'actual', url: producto.imagenUrl } : { tipo: 'ninguna' };
}

interface ProductoFormModalProps {
  abierto: boolean;
  // null = crear; un producto = editarlo.
  producto: Producto | null;
  onCerrar: () => void;
}

export function ProductoFormModal({ abierto, producto, onCerrar }: ProductoFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const crear = useCrearProducto();
  const actualizar = useActualizarProducto();
  const subirImagen = useSubirImagenProducto();
  const eliminarImagen = useEliminarImagenProducto();
  const categorias = useTodasLasCategorias(abierto);
  const [imagen, setImagen] = useState<ImagenFormulario>(imagenInicial(producto));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductoFormularioEntrada, unknown, ProductoFormularioSalida>({
    resolver: zodResolver(productoSchema),
    defaultValues: VACIO,
  });

  useEffect(() => {
    if (!abierto) return;
    reset(producto ? valoresDe(producto) : VACIO);
    setImagen(imagenInicial(producto));
  }, [abierto, producto, reset]);

  // Solo categorías activas, más la que el producto ya tiene aunque esté inactiva.
  const opcionesCategoria = (categorias.data ?? [])
    .filter((categoria) => categoria.activo || categoria.id === producto?.categoriaId)
    .map((categoria) => ({
      valor: categoria.id,
      etiqueta: categoria.activo ? categoria.nombre : `${categoria.nombre} (inactiva)`,
    }));

  // La imagen se guarda después de los datos. Si falla, los datos ya quedaron guardados.
  async function guardarImagen(guardado: Producto): Promise<void> {
    try {
      if (imagen.tipo === 'nueva') {
        await subirImagen.mutateAsync({ id: guardado.id, imagen: imagen.archivo });
      } else if (imagen.tipo === 'ninguna' && guardado.imagenUrl !== null) {
        await eliminarImagen.mutateAsync(guardado.id);
      }
    } catch (error: unknown) {
      toast.error(`El producto se guardó, pero la imagen no se pudo actualizar: ${extraerMensajeError(error)}`);
    }
  }

  const enviar = handleSubmit(async (datos) => {
    let guardado: Producto;
    try {
      if (producto) {
        // El stock solo se envía si se cambió, para no pisar movimientos recientes.
        const stockActual = datos.stockActual === producto.stockActual ? undefined : datos.stockActual;
        guardado = await actualizar.mutateAsync({ id: producto.id, datos: { ...datos, stockActual } });
      } else {
        guardado = await crear.mutateAsync(datos);
      }
    } catch (error: unknown) {
      if (extraerCodigoError(error) === 'NOMBRE_DUPLICADO') {
        setError('nombre', { message: extraerMensajeError(error) }, { shouldFocus: true });
        return;
      }
      aplicarErroresServidor(error, CAMPOS, setError);
      return;
    }

    await guardarImagen(guardado);
    toast.exito(producto ? 'Producto actualizado' : 'Producto creado');
    onCerrar();
  });

  const nombre = watch('nombre');
  const descripcion = watch('descripcion');
  const precio = watch('precioVenta');

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={producto ? 'Editar producto' : 'Nuevo producto'}
      descripcion={producto ? producto.nombre : 'Registra el producto con su precio y existencias.'}
      bloqueado={isSubmitting}
      tamano="lg"
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={idFormulario} cargando={isSubmitting}>
            {producto ? 'Guardar cambios' : 'Crear producto'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        {categorias.isError && <Alert tono="error">{extraerMensajeError(categorias.error)}</Alert>}
        <Input etiqueta="Nombre" autoComplete="off" maxLength={120} error={errors.nombre?.message} {...register('nombre')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            control={control}
            name="categoriaId"
            render={({ field }) => (
              <Select
                etiqueta="Categoría"
                placeholder={categorias.isPending ? 'Cargando categorías…' : 'Selecciona una categoría'}
                opciones={opcionesCategoria}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                error={errors.categoriaId?.message}
              />
            )}
          />
          <Input
            etiqueta="Precio de venta"
            inputMode="decimal"
            autoComplete="off"
            placeholder="18000"
            className="tabular-nums"
            error={errors.precioVenta?.message}
            ayuda={ayudaPrecio(precio)}
            {...register('precioVenta')}
          />
          <Input
            etiqueta="Stock actual"
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            error={errors.stockActual?.message}
            {...register('stockActual')}
          />
          <Input
            etiqueta="Stock mínimo de alerta"
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            error={errors.stockMinimo?.message}
            ayuda="Con esta cantidad o menos se marca «Stock bajo»."
            {...register('stockMinimo')}
          />
        </div>
        <Input
          etiqueta="Fecha de vencimiento (opcional)"
          type="date"
          error={errors.fechaVencimiento?.message}
          {...register('fechaVencimiento')}
        />
        <Textarea
          etiqueta="Descripción (opcional)"
          rows={3}
          maxLength={LONGITUD_DESCRIPCION}
          longitudActual={descripcion.length}
          error={errors.descripcion?.message}
          ayuda="Se muestra en la página pública si el producto es visible."
          {...register('descripcion')}
        />

        <SeccionImagenCatalogo
          valor={imagen}
          onCambiar={setImagen}
          urlGuardada={producto?.imagenUrl ?? null}
          nombreElemento={nombre}
          deshabilitado={isSubmitting}
        />

        <div className="flex flex-col divide-y divide-borde rounded-control border border-borde px-4 py-1">
          <Controller
            control={control}
            name="activo"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Producto activo"
                descripcion="Los productos inactivos no aparecen en la consulta ni se pueden vender."
                activado={field.value}
                onCambiar={field.onChange}
                deshabilitado={isSubmitting}
              />
            )}
          />
          <Controller
            control={control}
            name="visiblePublico"
            render={({ field }) => (
              <Switch
                className="py-3"
                etiqueta="Mostrar en la página pública"
                descripcion="Si lo desactivas, solo el equipo verá este producto en el panel."
                activado={field.value}
                onCambiar={field.onChange}
                deshabilitado={isSubmitting}
              />
            )}
          />
        </div>
      </form>
    </Modal>
  );
}
