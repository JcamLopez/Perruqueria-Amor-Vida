import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { GestorFotos, type FotoPendiente } from '../../components/GestorFotos';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import {
  useActualizarAnimal,
  useAnimales,
  useCrearAnimal,
  useEliminarFotoAnimal,
  useReordenarFotosAnimal,
  useSubirFotoAnimal,
} from '../../hooks/useAdopcion';
import { useToast } from '../../hooks/useToast';
import { animalSchema, type AnimalFormularioEntrada, type AnimalFormularioSalida } from '../../schemas/adopcion.schema';
import { extraerMensajeError } from '../../services/api';
import type { AnimalAdopcion } from '../../types/adopcion.types';
import { ETIQUETA_ESPECIE, ETIQUETA_SEXO, MAXIMO_FOTOS_ADOPCION } from '../../utils/adopcion';
import { ETIQUETA_TAMANO } from '../../utils/citas';
import { aplicarErroresServidor } from '../../utils/erroresFormulario';
import { comprimirFoto, validarFoto } from '../../utils/fotos';

const CAMPOS = ['nombre', 'especie', 'tamano', 'sexo', 'edadAproximada', 'raza', 'descripcion'] as const;

const opciones = (etiquetas: Readonly<Record<string, string>>) =>
  Object.entries(etiquetas).map(([valor, etiqueta]) => ({ valor, etiqueta }));

const VACIO: AnimalFormularioEntrada = {
  nombre: '',
  especie: 'PERRO',
  tamano: 'MEDIANO',
  sexo: 'MACHO',
  edadAproximada: '',
  raza: '',
  vacunado: false,
  esterilizado: false,
  descripcion: '',
  visiblePublico: true,
};

const aFormulario = (animal: AnimalAdopcion): AnimalFormularioEntrada => ({
  nombre: animal.nombre,
  especie: animal.especie,
  tamano: animal.tamano,
  sexo: animal.sexo,
  edadAproximada: animal.edadAproximada,
  raza: animal.raza ?? '',
  vacunado: animal.vacunado,
  esterilizado: animal.esterilizado,
  descripcion: animal.descripcion,
  visiblePublico: animal.visiblePublico,
});

interface AnimalFormModalProps {
  // null = crear; un id = editar. El modal se monta solo mientras está abierto.
  animalId: number | null;
  onCerrar: () => void;
}

export function AnimalFormModal({ animalId, onCerrar }: AnimalFormModalProps) {
  const idFormulario = useId();
  const toast = useToast();
  const animales = useAnimales();
  const crear = useCrearAnimal();
  const actualizar = useActualizarAnimal();
  const subir = useSubirFotoAnimal();
  const reordenar = useReordenarFotosAnimal();
  const quitar = useEliminarFotoAnimal();
  // Una vez creado, todo lo que sigue es edición: reintentar nunca duplica el animal.
  const [idActual, setIdActual] = useState(animalId);
  const [pendientes, setPendientes] = useState<FotoPendiente[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const animal = animales.data?.find((item) => item.id === idActual) ?? null;
  const guardadas = animal?.fotos ?? [];

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<AnimalFormularioEntrada, unknown, AnimalFormularioSalida>({
    resolver: zodResolver(animalSchema),
    defaultValues: animal ? aFormulario(animal) : VACIO,
  });

  // Libera las vistas previas al cerrar.
  const vistas = useRef(pendientes);
  vistas.current = pendientes;
  useEffect(() => () => vistas.current.forEach((foto) => URL.revokeObjectURL(foto.vista)), []);

  // Sube de una en una, en el orden elegido. Las que fallan quedan en pantalla con su motivo.
  async function subirFotos(id: number, fotos: FotoPendiente[]): Promise<number> {
    setSubiendo(true);
    let fallidas = 0;
    for (const foto of fotos) {
      try {
        await subir.mutateAsync({ id, archivo: foto.archivo });
        URL.revokeObjectURL(foto.vista);
        setPendientes((lista) => lista.filter((item) => item.clave !== foto.clave));
      } catch (error: unknown) {
        fallidas += 1;
        const motivo = extraerMensajeError(error);
        setPendientes((lista) => lista.map((item) => (item.clave === foto.clave ? { ...item, error: motivo } : item)));
        toast.error(`No se pudo subir "${foto.archivo.name}": ${motivo}`);
      }
    }
    setSubiendo(false);
    return fallidas;
  }

  async function elegir(archivos: File[]) {
    const cupo = MAXIMO_FOTOS_ADOPCION - guardadas.length - pendientes.length;
    if (archivos.length > cupo) toast.error(`Máximo ${MAXIMO_FOTOS_ADOPCION} fotos por animal`);
    const nuevas: FotoPendiente[] = [];
    for (const original of archivos.slice(0, cupo)) {
      const archivo = await comprimirFoto(original);
      const problema = validarFoto(archivo);
      if (problema) {
        toast.error(`"${original.name}": ${problema}`);
        continue;
      }
      nuevas.push({ clave: crypto.randomUUID(), archivo, vista: URL.createObjectURL(archivo), error: null });
    }
    if (nuevas.length === 0) return;
    setPendientes((lista) => [...lista, ...nuevas]);
    // Con el animal ya guardado, las fotos suben de inmediato.
    if (idActual !== null) await subirFotos(idActual, nuevas);
  }

  const alFallar = (error: unknown) => toast.error(extraerMensajeError(error));

  const enviar = handleSubmit(async (datos) => {
    try {
      if (idActual !== null) {
        await actualizar.mutateAsync({ id: idActual, datos });
        toast.exito('Cambios guardados');
        onCerrar();
        return;
      }
      const creado = await crear.mutateAsync(datos);
      setIdActual(creado.id);
      reset(aFormulario(creado));
      if ((await subirFotos(creado.id, pendientes)) === 0) {
        toast.exito(`${creado.nombre} quedó registrado`);
        onCerrar();
      }
    } catch (error: unknown) {
      aplicarErroresServidor(error, CAMPOS, setError);
    }
  });

  const trabajando = isSubmitting || subiendo;
  const editando = idActual !== null;

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={editando ? 'Editar animal' : 'Nuevo animal en adopción'}
      descripcion="Se muestra en la sección “Adopción” de la página pública."
      tamano="lg"
      bloqueado={trabajando}
      pie={
        <>
          <Button variante="secundario" onClick={onCerrar} disabled={trabajando}>
            {editando && !isDirty ? 'Listo' : 'Cancelar'}
          </Button>
          <Button type="submit" form={idFormulario} cargando={trabajando} disabled={editando && !isDirty}>
            {editando ? 'Guardar cambios' : 'Guardar animal'}
          </Button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="flex flex-col gap-5">
        {errors.root?.message && <Alert tono="error">{errors.root.message}</Alert>}
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Input etiqueta="Nombre" autoComplete="off" maxLength={60} error={errors.nombre?.message} {...register('nombre')} />
          <Select etiqueta="Especie" opciones={opciones(ETIQUETA_ESPECIE)} {...register('especie')} />
          <Select etiqueta="Sexo" opciones={opciones(ETIQUETA_SEXO)} {...register('sexo')} />
          <Select etiqueta="Tamaño" opciones={opciones(ETIQUETA_TAMANO)} {...register('tamano')} />
          <Input
            etiqueta="Edad aproximada"
            autoComplete="off"
            maxLength={40}
            placeholder="Ej.: 3 meses, 2 años"
            error={errors.edadAproximada?.message}
            {...register('edadAproximada')}
          />
          <Input
            etiqueta="Raza (opcional)"
            autoComplete="off"
            maxLength={60}
            error={errors.raza?.message}
            {...register('raza')}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <Checkbox etiqueta="Está vacunado" {...register('vacunado')} />
          <Checkbox etiqueta="Está esterilizado" {...register('esterilizado')} />
        </div>
        <Textarea
          etiqueta="Descripción"
          rows={4}
          maxLength={1000}
          longitudActual={watch('descripcion').length}
          placeholder="Carácter, cómo se lleva con niños u otros animales, cuidados que necesita…"
          error={errors.descripcion?.message}
          {...register('descripcion')}
        />
        <Switch
          etiqueta="Visible en la página pública"
          descripcion="Puedes ocultarlo sin borrarlo."
          activado={watch('visiblePublico')}
          onCambiar={(valor) => setValue('visiblePublico', valor, { shouldDirty: true })}
        />
      </form>

      <div className="mt-6 border-t border-borde pt-5">
        <GestorFotos
          titulo="Fotos"
          ayuda="La primera es la portada. JPG, PNG o WEBP hasta 5 MB."
          maximo={MAXIMO_FOTOS_ADOPCION}
          conPortada
          guardadas={guardadas}
          pendientes={pendientes}
          ocupado={trabajando || reordenar.isPending || quitar.isPending}
          puedeReintentar={editando}
          onElegir={(archivos) => void elegir(archivos)}
          onOrdenar={(ids) => {
            if (idActual !== null) reordenar.mutate({ id: idActual, ids }, { onError: alFallar });
          }}
          onQuitar={(fotoId) => {
            if (idActual !== null) quitar.mutate({ id: idActual, fotoId }, { onError: alFallar });
          }}
          onCambiarPendientes={setPendientes}
          onReintentar={() => {
            if (idActual !== null) void subirFotos(idActual, pendientes.filter((foto) => foto.error));
          }}
        />
      </div>
    </Modal>
  );
}
