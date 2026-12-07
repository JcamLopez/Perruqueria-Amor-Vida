import { MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useAnimacionEntrada } from '../../hooks/useAnimacionEntrada';
import type { CatalogoPublico, Disponibilidad } from '../../types/publico.types';
import { cn } from '../../utils/cn';
import { enlaceWhatsapp } from '../../utils/whatsapp';
import { Seccion } from './Seccion';
import { TarjetaItem } from './TarjetaItem';
import { ETIQUETAS_DISPONIBILIDAD, mensajeProducto } from './textosPublicos';

const ESTILOS_DISPONIBILIDAD: Readonly<Record<Disponibilidad, { insignia: string; punto: string }>> = {
  DISPONIBLE: { insignia: 'text-exito', punto: 'bg-exito' },
  ULTIMAS_UNIDADES: { insignia: 'text-marca-700', punto: 'bg-acento-500' },
  AGOTADO: { insignia: 'text-texto-suave', punto: 'bg-texto-suave/50' },
};

// Búsqueda sin distinguir mayúsculas ni tildes.
const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

interface CatalogoProductosProps {
  catalogo: Pick<CatalogoPublico, 'productos' | 'categorias'>;
  // Número de WhatsApp normalizado del negocio, o null si no está configurado.
  whatsapp: string | null;
}

export function CatalogoProductos({ catalogo, whatsapp }: CatalogoProductosProps) {
  const idBuscador = useId();
  const revelar = useAnimacionEntrada<HTMLDivElement>();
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
  // La clave cambia con el filtro para que las tarjetas vuelvan a aparecer con su transición.
  const claveFiltro = `${categoria ?? 'todas'}-${texto}`;

  return (
    <Seccion
      id="productos"
      antetitulo="Tienda"
      titulo="Productos para tu mascota"
      descripcion="Precios actualizados y disponibilidad en tienda. Apártalos por WhatsApp."
    >
      <div className="mb-8 flex flex-col gap-4">
        <div className="relative max-w-xl">
          <label htmlFor={idBuscador} className="sr-only">
            Buscar productos
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-texto-suave"
          />
          <input
            id={idBuscador}
            type="search"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Buscar productos"
            className="h-12 w-full rounded-full border border-borde bg-crema pr-12 pl-12 text-base transition-colors placeholder:text-texto-suave/80 focus:border-marca-700 focus:bg-superficie focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-texto-suave hover:bg-marca-50 hover:text-marca-700"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
        <div
          role="group"
          aria-label="Filtrar por categoría"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {[{ id: null, nombre: 'Todas' }, ...categorias].map((opcion) => (
            <button
              key={opcion.id ?? 'todas'}
              type="button"
              aria-pressed={categoria === opcion.id}
              onClick={() => setCategoria(opcion.id)}
              className={cn(
                'h-10 shrink-0 rounded-full border px-5 text-sm font-semibold whitespace-nowrap transition-colors',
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
        {filtrados.length === 1 ? '1 producto encontrado' : `${filtrados.length} productos encontrados`}
      </p>
      {filtrados.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-tarjeta border border-dashed border-borde bg-crema px-6 py-12 text-center motion-safe:animate-aparecer">
          <ShoppingBag aria-hidden className="size-8 text-marca-700" />
          <p className="text-base text-texto">No encontramos productos con esa búsqueda.</p>
          <button
            type="button"
            onClick={() => {
              setBusqueda('');
              setCategoria(null);
            }}
            className="text-sm font-semibold text-marca-700 hover:underline"
          >
            Ver todos los productos
          </button>
        </div>
      ) : (
        <div key={claveFiltro} ref={revelar} data-revelar-grupo className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtrados.map((producto) => {
            const estilo = ESTILOS_DISPONIBILIDAD[producto.disponibilidad];
            const agotado = producto.disponibilidad === 'AGOTADO';
            return (
              <div key={producto.id} className="min-w-0">
                <TarjetaItem
                  item={producto}
                  alt={`${producto.nombre}, producto de ${producto.categoria}`}
                  iconoRespaldo={ShoppingBag}
                  atenuada={agotado}
                  insignias={
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full bg-superficie px-3 py-1 text-xs font-semibold shadow-suave',
                        estilo.insignia,
                      )}
                    >
                      <span aria-hidden className={cn('size-1.5 rounded-full', estilo.punto)} />
                      {ETIQUETAS_DISPONIBILIDAD[producto.disponibilidad]}
                    </span>
                  }
                  accion={
                    whatsapp ? (
                      <a
                        href={enlaceWhatsapp(whatsapp, mensajeProducto(producto.nombre, producto.disponibilidad))}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${agotado ? 'Preguntar cuándo llega' : 'Apartar por WhatsApp'}: ${producto.nombre}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-marca-100 px-3 text-sm font-semibold text-marca-700 transition-colors hover:border-marca-700 hover:bg-marca-50"
                      >
                        <MessageCircle aria-hidden className="size-4" />
                        {agotado ? 'Preguntar' : 'Apartar'}
                      </a>
                    ) : undefined
                  }
                >
                  <p className="text-xs font-medium text-texto-suave">{producto.categoria}</p>
                </TarjetaItem>
              </div>
            );
          })}
        </div>
      )}
    </Seccion>
  );
}
