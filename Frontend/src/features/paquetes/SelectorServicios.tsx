import { useId, useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { Spinner } from '../../components/ui/Spinner';
import type { Servicio } from '../../types/servicios.types';
import { formatearCOP } from '../../utils/moneda';

interface SelectorServiciosProps {
  // Servicios activos más los inactivos que el paquete ya incluye.
  opciones: Servicio[];
  seleccionados: number[];
  onCambiar: (ids: number[]) => void;
  cargando: boolean;
  errorCarga: string | null;
  onReintentar: () => void;
  error?: string;
  deshabilitado?: boolean;
}

// Sin tildes ni mayúsculas, para que "unas" encuentre "uñas".
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function SelectorServicios({
  opciones,
  seleccionados,
  onCambiar,
  cargando,
  errorCarga,
  onReintentar,
  error,
  deshabilitado = false,
}: SelectorServiciosProps) {
  const idTitulo = useId();
  const [busqueda, setBusqueda] = useState('');
  const termino = normalizar(busqueda.trim());
  const visibles = opciones.filter((servicio) => normalizar(servicio.nombre).includes(termino));

  function alternar(id: number, marcado: boolean) {
    onCambiar(marcado ? [...seleccionados, id] : seleccionados.filter((actual) => actual !== id));
  }

  return (
    <div role="group" aria-labelledby={idTitulo} className="flex flex-col gap-2">
      <span id={idTitulo} className="text-sm font-medium text-texto">
        Servicios incluidos ({seleccionados.length} seleccionados)
      </span>

      {cargando ? (
        <div className="flex justify-center rounded-control border border-borde p-4">
          <Spinner etiqueta="Cargando servicios" />
        </div>
      ) : errorCarga ? (
        <div className="flex flex-col items-start gap-2">
          <Alert tono="error">{errorCarga}</Alert>
          <Button variante="secundario" tamano="sm" onClick={onReintentar}>
            Reintentar
          </Button>
        </div>
      ) : (
        <>
          <CampoBusqueda
            etiqueta="Filtrar servicios"
            placeholder="Filtrar servicios"
            valor={busqueda}
            onCambiar={setBusqueda}
          />
          <ul className="max-h-56 divide-y divide-borde overflow-y-auto rounded-control border border-borde px-3">
            {visibles.map((servicio) => (
              <li key={servicio.id} className="py-1">
                <Checkbox
                  checked={seleccionados.includes(servicio.id)}
                  disabled={deshabilitado}
                  onChange={(evento) => alternar(servicio.id, evento.target.checked)}
                  etiqueta={
                    <span className="flex flex-wrap items-center gap-2">
                      {servicio.nombre}
                      {!servicio.activo && <Badge tono="peligro">Inactivo: quítalo</Badge>}
                    </span>
                  }
                  descripcion={<span className="tabular-nums">{formatearCOP(servicio.precio)}</span>}
                />
              </li>
            ))}
            {visibles.length === 0 && (
              <li className="py-3 text-sm text-texto-suave">
                {opciones.length === 0 ? 'No hay servicios activos.' : 'Ningún servicio coincide.'}
              </li>
            )}
          </ul>
        </>
      )}

      {error && (
        <p role="alert" className="text-xs text-peligro">
          {error}
        </p>
      )}
    </div>
  );
}
