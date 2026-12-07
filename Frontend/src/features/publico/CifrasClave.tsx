import { useContador } from '../../hooks/useContador';
import type { CatalogoPublico } from '../../types/publico.types';

function Cifra({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  const [ref, actual] = useContador<HTMLLIElement>(valor);
  return (
    <li ref={ref} className="flex min-w-32 flex-1 flex-col items-center gap-1 text-center">
      <span aria-hidden className="font-marca text-5xl font-extrabold text-marca-700 tabular-nums sm:text-6xl">
        {actual}
      </span>
      <span className="sr-only">{valor}</span>
      <span className="text-sm font-semibold text-texto-suave">{etiqueta}</span>
    </li>
  );
}

// Cifras tomadas del catálogo real; las que están en cero no se muestran.
export function CifrasClave({ catalogo }: { catalogo: CatalogoPublico }) {
  const cifras = [
    { valor: catalogo.servicios.length, uno: 'Servicio disponible', varios: 'Servicios disponibles' },
    { valor: catalogo.paquetes.length, uno: 'Paquete de cuidado', varios: 'Paquetes de cuidado' },
    { valor: catalogo.productos.length, uno: 'Producto en vitrina', varios: 'Productos en vitrina' },
    { valor: catalogo.campanas.length, uno: 'Programa de premios', varios: 'Programas de premios' },
  ].filter((cifra) => cifra.valor > 0);
  if (cifras.length === 0) return null;
  return (
    <div className="bg-crema">
      <ul aria-label="Cifras del negocio" className="mx-auto flex w-full max-w-6xl flex-wrap justify-center gap-6 px-4 py-10 sm:px-6">
        {cifras.map(({ valor, uno, varios }) => (
          <Cifra key={varios} valor={valor} etiqueta={valor === 1 ? uno : varios} />
        ))}
      </ul>
    </div>
  );
}
