import { useState } from 'react';
import { CampoBusqueda } from '../../components/CampoBusqueda';
import { Badge } from '../../components/ui/Badge';
import type { CatalogoPublico, Disponibilidad } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { Seccion } from './Seccion';
import { TarjetaItem } from './TarjetaItem';
import { ETIQUETAS_DISPONIBILIDAD } from './textosPublicos';

const TONOS = {
  DISPONIBLE: 'exito',
  ULTIMAS_UNIDADES: 'marca',
  AGOTADO: 'neutro',
} as const satisfies Record<Disponibilidad, string>;

// Búsqueda sin distinguir mayúsculas ni tildes.
const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function CatalogoProductos({ catalogo }: { catalogo: Pick<CatalogoPublico, 'productos' | 'categorias'> }) {
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState<number | null>(null);
  const { productos, categorias } = catalogo;
  if (productos.length === 0) return null;

  const texto = sinTildes(busqueda.trim());
  const filtrados = productos.filter(
    (producto) =>
      (categoria === null || producto.categoriaId === categoria) &&
      (texto === '' || sinTildes(`${producto.nombre} ${producto.descripcion ?? ''}`).includes(texto)),
  );

  return (
    <Seccion id="productos" titulo="Productos para tu mascota" descripcion="Precios actualizados y disponibilidad en tienda.">
      <div className="mb-5 flex flex-col gap-3">
        <div className="max-w-xl">
          <CampoBusqueda etiqueta="Buscar productos" placeholder="Buscar productos" valor={busqueda} onCambiar={setBusqueda} />
        </div>
        <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
          {[{ id: null, nombre: 'Todas' }, ...categorias].map((opcion) => (
            <button
              key={opcion.id ?? 'todas'}
              type="button"
              aria-pressed={categoria === opcion.id}
              onClick={() => setCategoria(opcion.id)}
              className={cn(
                'h-10 rounded-full border px-4 text-sm font-medium transition-colors',
                categoria === opcion.id
                  ? 'border-marca-700 bg-marca-700 text-white'
                  : 'border-borde bg-superficie text-texto hover:border-marca-700 hover:text-marca-700',
              )}
            >
              {opcion.nombre}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {filtrados.length} productos encontrados
      </p>
      {filtrados.length === 0 ? (
        <p className="text-texto-suave">No encontramos productos con esa búsqueda.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtrados.map((producto) => (
            <TarjetaItem
              key={producto.id}
              item={producto}
              alt={`${producto.nombre}, producto de ${producto.categoria}`}
              etiquetas={
                <Badge tono={TONOS[producto.disponibilidad]}>{ETIQUETAS_DISPONIBILIDAD[producto.disponibilidad]}</Badge>
              }
            >
              <p className="text-xs text-texto-suave">{producto.categoria}</p>
            </TarjetaItem>
          ))}
        </div>
      )}
    </Seccion>
  );
}
