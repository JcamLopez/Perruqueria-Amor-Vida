import { ChevronDown, X } from 'lucide-react';
import { useId, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { CampoMensajes, claseControl, claseControlError } from './Input';
import { Spinner } from './Spinner';

interface ComboboxProps<T> {
  etiqueta: string;
  ocultarEtiqueta?: boolean;
  placeholder?: string;
  // Texto que escribe la persona; el componente padre lo usa para consultar opciones.
  busqueda: string;
  onCambiarBusqueda: (texto: string) => void;
  opciones: T[];
  obtenerClave: (opcion: T) => string | number;
  obtenerTexto: (opcion: T) => string;
  renderOpcion?: (opcion: T) => ReactNode;
  seleccion: T | null;
  onSeleccionar: (opcion: T | null) => void;
  cargando?: boolean;
  mensajeVacio?: string;
  permitirLimpiar?: boolean;
  error?: string;
  ayuda?: string;
  deshabilitado?: boolean;
}

// Selector con búsqueda (patrón ARIA combobox + listbox). Las opciones las provee el padre.
export function Combobox<T>({
  etiqueta,
  ocultarEtiqueta = false,
  placeholder,
  busqueda,
  onCambiarBusqueda,
  opciones,
  obtenerClave,
  obtenerTexto,
  renderOpcion,
  seleccion,
  onSeleccionar,
  cargando = false,
  mensajeVacio = 'No hay resultados',
  permitirLimpiar = false,
  error,
  ayuda,
  deshabilitado = false,
}: ComboboxProps<T>) {
  const idCampo = useId();
  const idLista = useId();
  const [abierto, setAbierto] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);

  const opcionActiva = indiceActivo >= 0 ? opciones[indiceActivo] : undefined;
  const idOpcion = (opcion: T) => `${idLista}-${String(obtenerClave(opcion))}`;
  // Cerrado muestra la selección; abierto muestra lo que se está escribiendo.
  const valorVisible = abierto ? busqueda : seleccion ? obtenerTexto(seleccion) : '';

  function abrir() {
    if (deshabilitado) return;
    if (!abierto) {
      onCambiarBusqueda('');
      setIndiceActivo(-1);
    }
    setAbierto(true);
  }

  function cerrar() {
    setAbierto(false);
    setIndiceActivo(-1);
  }

  function elegir(opcion: T) {
    onSeleccionar(opcion);
    cerrar();
  }

  function alPresionar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      if (!abierto) {
        abrir();
        return;
      }
      setIndiceActivo((actual) => Math.min(actual + 1, opciones.length - 1));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setIndiceActivo((actual) => Math.max(actual - 1, 0));
    } else if (evento.key === 'Enter' && abierto) {
      evento.preventDefault();
      if (opcionActiva !== undefined) elegir(opcionActiva);
    } else if (evento.key === 'Escape' && abierto) {
      // Cierra solo la lista, sin cerrar el modal que pueda contenerla.
      evento.preventDefault();
      evento.nativeEvent.stopPropagation();
      cerrar();
    }
  }

  function alPerderFoco(evento: FocusEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) cerrar();
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className={cn('text-sm font-medium text-texto', ocultarEtiqueta && 'sr-only')}>
        {etiqueta}
      </label>
      <div className="relative" onBlur={alPerderFoco}>
        <input
          id={idCampo}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={abierto && opcionActiva !== undefined ? idOpcion(opcionActiva) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${idCampo}-mensaje` : undefined}
          placeholder={placeholder}
          disabled={deshabilitado}
          value={valorVisible}
          onFocus={abrir}
          onClick={abrir}
          onChange={(evento) => {
            onCambiarBusqueda(evento.target.value);
            // Ninguna opción activa hasta que la persona use las flechas.
            setIndiceActivo(-1);
            setAbierto(true);
          }}
          onKeyDown={alPresionar}
          className={cn(claseControl, 'pr-16', error && claseControlError)}
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2">
          {permitirLimpiar && seleccion && !deshabilitado ? (
            <button
              type="button"
              onClick={() => {
                onSeleccionar(null);
                cerrar();
              }}
              aria-label={`Quitar ${etiqueta.toLowerCase()}`}
              className="flex size-8 items-center justify-center rounded-md text-texto-suave hover:bg-marca-50 hover:text-marca-700"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : (
            <ChevronDown aria-hidden className="pointer-events-none mr-1 size-4 text-texto-suave" />
          )}
        </div>

        {abierto && (
          <ul
            id={idLista}
            role="listbox"
            aria-label={etiqueta}
            className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-control border border-borde bg-superficie p-1 shadow-suave"
          >
            {cargando && opciones.length === 0 && (
              <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-texto-suave">
                <Spinner tamano="sm" etiqueta="Buscando" />
                Buscando…
              </li>
            )}
            {!cargando && opciones.length === 0 && (
              <li className="px-3 py-2.5 text-sm text-texto-suave">{mensajeVacio}</li>
            )}
            {opciones.map((opcion, indice) => {
              const seleccionada = seleccion !== null && obtenerClave(seleccion) === obtenerClave(opcion);
              return (
                <li
                  key={obtenerClave(opcion)}
                  id={idOpcion(opcion)}
                  role="option"
                  aria-selected={seleccionada}
                  // Evita que el input pierda el foco antes de registrar la selección.
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={() => elegir(opcion)}
                  onMouseEnter={() => setIndiceActivo(indice)}
                  className={cn(
                    'cursor-pointer rounded-md px-3 py-2 text-sm text-texto',
                    indice === indiceActivo && 'bg-marca-50',
                    seleccionada && 'font-semibold text-marca-700',
                  )}
                >
                  {renderOpcion ? renderOpcion(opcion) : obtenerTexto(opcion)}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <CampoMensajes id={idCampo} error={error} ayuda={ayuda} />
    </div>
  );
}
