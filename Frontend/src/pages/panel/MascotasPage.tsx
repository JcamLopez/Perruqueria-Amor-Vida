import { Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { EncabezadoPagina } from '../../components/EncabezadoPagina';
import { EstadoConsulta } from '../../components/EstadoConsulta';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Paginacion } from '../../components/Paginacion';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { ControlSegmentado } from '../../components/ui/ControlSegmentado';
import { CambiarEstadoMascotaDialog } from '../../features/mascotas/CambiarEstadoMascotaDialog';
import { MascotaFormModal } from '../../features/mascotas/MascotaFormModal';
import { MascotasTabla } from '../../features/mascotas/MascotasTabla';
import { SelectorPropietario } from '../../features/mascotas/SelectorPropietario';
import { useMascotas } from '../../hooks/useMascotas';
import { useBusquedaUrl, useParametrosUrl } from '../../hooks/useParametrosUrl';
import { extraerMensajeError } from '../../services/api';
import type { Especie, Mascota, PropietarioDeMascota } from '../../types/mascotas.types';
import { cn } from '../../utils/cn';

const POR_PAGINA = 20;

type FiltroEspecie = 'todas' | Especie;
type FiltroEstado = 'todos' | 'activos' | 'inactivos';

const OPCIONES_ESPECIE: Array<{ valor: FiltroEspecie; etiqueta: string }> = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'PERRO', etiqueta: 'Perros' },
  { valor: 'GATO', etiqueta: 'Gatos' },
];

const OPCIONES_ESTADO: Array<{ valor: FiltroEstado; etiqueta: string }> = [
  { valor: 'todos', etiqueta: 'Todas' },
  { valor: 'activos', etiqueta: 'Activas' },
  { valor: 'inactivos', etiqueta: 'Inactivas' },
];

export function MascotasPage() {
  const navegar = useNavigate();
  const url = useParametrosUrl();
  const q = url.texto('q');
  const especieUrl = url.texto('especie');
  const especie: Especie | undefined = especieUrl === 'PERRO' || especieUrl === 'GATO' ? especieUrl : undefined;
  const soloBravos = url.booleano('esBravo') === true;
  const activo = url.booleano('activo');
  const propietarioId = url.entero('propietarioId');
  const pagina = url.entero('pagina', 1) ?? 1;
  const [busqueda, setBusqueda] = useBusquedaUrl(q, url.actualizar);

  const mascotas = useMascotas({
    q: q || undefined,
    especie,
    esBravo: soloBravos ? true : undefined,
    activo,
    propietarioId,
    pagina,
    porPagina: POR_PAGINA,
  });

  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [propietarioElegido, setPropietarioElegido] = useState<PropietarioDeMascota | null>(null);
  const [formulario, setFormulario] = useState<{ mascota: Mascota | null } | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<Mascota | null>(null);

  // Si el filtro de propietario viene en la URL (al recargar), su nombre se toma de los resultados.
  const datos = mascotas.data;
  const propietarioFiltro: PropietarioDeMascota | null =
    propietarioId === undefined
      ? null
      : propietarioElegido?.id === propietarioId
        ? propietarioElegido
        : (datos?.datos.find((mascota) => mascota.propietario.id === propietarioId)?.propietario ?? {
            id: propietarioId,
            documento: '',
            nombreCompleto: `Propietario n.º ${propietarioId}`,
            telefono: '',
            activo: true,
          });

  const estado: FiltroEstado = activo === undefined ? 'todos' : activo ? 'activos' : 'inactivos';
  const filtrosSecundarios = [especie, soloBravos || undefined, activo, propietarioId].filter(
    (valor) => valor !== undefined,
  ).length;
  const hayFiltros = q !== '' || filtrosSecundarios > 0;

  function quitarFiltros() {
    setBusqueda('');
    setPropietarioElegido(null);
    url.actualizar({ q: undefined, especie: undefined, esBravo: undefined, activo: undefined, propietarioId: undefined });
  }

  return (
    <>
      <MetaPrivada titulo="Mascotas" />
      <EncabezadoPagina
        titulo="Mascotas"
        descripcion="Fichas de perros y gatos con su comportamiento y consentimiento informado."
        accion={
          <Button
            icono={<Plus aria-hidden className="size-4" />}
            onClick={() => setFormulario({ mascota: null })}
            className="w-full sm:w-auto"
          >
            Agregar mascota
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex gap-2">
          <CampoBusqueda
            etiqueta="Buscar mascotas"
            placeholder="Mascota, documento o propietario"
            valor={busqueda}
            onCambiar={setBusqueda}
            className="flex-1"
          />
          <Button
            variante="secundario"
            className="md:hidden"
            icono={<SlidersHorizontal aria-hidden className="size-4" />}
            aria-expanded={filtrosAbiertos}
            aria-controls="filtros-mascotas"
            onClick={() => setFiltrosAbiertos((abierto) => !abierto)}
          >
            Filtros{filtrosSecundarios > 0 ? ` (${filtrosSecundarios})` : ''}
          </Button>
        </div>

        <div
          id="filtros-mascotas"
          className={cn(
            'flex-col gap-4 rounded-tarjeta border border-borde bg-superficie p-4 md:flex md:flex-row md:flex-wrap md:items-end md:border-0 md:bg-transparent md:p-0',
            filtrosAbiertos ? 'flex' : 'hidden',
          )}
        >
          <ControlSegmentado
            etiqueta="Especie"
            opciones={OPCIONES_ESPECIE}
            valor={especie ?? 'todas'}
            onCambiar={(valor) => url.actualizar({ especie: valor === 'todas' ? undefined : valor })}
          />
          <ControlSegmentado
            etiqueta="Estado"
            opciones={OPCIONES_ESTADO}
            valor={estado}
            onCambiar={(valor) =>
              url.actualizar({ activo: valor === 'todos' ? undefined : valor === 'activos' ? 'true' : 'false' })
            }
          />
          <div className="md:w-72">
            <SelectorPropietario
              soloActivos={false}
              permitirLimpiar
              placeholder="Todos los propietarios"
              seleccion={propietarioFiltro}
              onSeleccionar={(elegido) => {
                setPropietarioElegido(elegido);
                url.actualizar({ propietarioId: elegido?.id });
              }}
            />
          </div>
          <div className="flex h-11 items-center">
            <Checkbox
              etiqueta="Solo bravos"
              checked={soloBravos}
              onChange={(evento) => url.actualizar({ esBravo: evento.target.checked ? 'true' : undefined })}
            />
          </div>
        </div>
      </div>

      <EstadoConsulta
        cargando={mascotas.isPending}
        error={mascotas.isError ? extraerMensajeError(mascotas.error) : null}
        vacio={(datos?.total ?? 0) === 0}
        textoCargando="Cargando mascotas"
        mensajeVacio={
          hayFiltros ? (
            <div className="flex flex-col items-start gap-3">
              <p>Ninguna mascota coincide con la búsqueda o los filtros.</p>
              <Button variante="secundario" tamano="sm" onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            </div>
          ) : (
            'Aún no hay mascotas. Agrega la primera; necesitarás a su propietario ya registrado.'
          )
        }
        onReintentar={() => void mascotas.refetch()}
      >
        {datos && (
          <>
            <MascotasTabla
              mascotas={datos.datos}
              onEditar={(mascota) => setFormulario({ mascota })}
              onCambiarEstado={setCambiandoEstado}
            />
            <Paginacion
              pagina={datos.pagina}
              porPagina={datos.porPagina}
              total={datos.total}
              actualizando={mascotas.isPlaceholderData}
              onCambiarPagina={(nueva) => url.actualizar({ pagina: nueva })}
              sustantivo={{ singular: 'mascota', plural: 'mascotas' }}
            />
          </>
        )}
      </EstadoConsulta>

      <MascotaFormModal
        abierto={formulario !== null}
        mascota={formulario?.mascota ?? null}
        onCerrar={() => setFormulario(null)}
        onAgregada={(mascota) => void navegar(`/panel/mascotas/${mascota.id}`)}
      />
      <CambiarEstadoMascotaDialog mascota={cambiandoEstado} onCerrar={() => setCambiandoEstado(null)} />
    </>
  );
}
