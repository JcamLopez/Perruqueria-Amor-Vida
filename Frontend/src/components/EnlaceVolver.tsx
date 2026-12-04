import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

// Enlace discreto para regresar al listado desde una ficha.
export function EnlaceVolver({ a, texto }: { a: string; texto: string }) {
  return (
    <Link
      to={a}
      className="mb-4 inline-flex items-center gap-1 rounded-control py-1 pr-2 text-sm font-medium text-marca-700 hover:text-marca-800"
    >
      <ChevronLeft aria-hidden className="size-4" />
      {texto}
    </Link>
  );
}
