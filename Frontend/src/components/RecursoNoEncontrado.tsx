import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clasesBoton } from './ui/Button';
import { Card } from './ui/Card';

interface RecursoNoEncontradoProps {
  mensaje: string;
  volverA: string;
  textoVolver: string;
}

// Estado de una ficha cuyo registro no existe (id inválido o enlace viejo).
export function RecursoNoEncontrado({ mensaje, volverA, textoVolver }: RecursoNoEncontradoProps) {
  return (
    <Card className="flex max-w-xl flex-col items-start gap-4 p-6">
      <p className="text-texto">{mensaje}</p>
      <Link to={volverA} className={clasesBoton('secundario', 'sm')}>
        <ChevronLeft aria-hidden className="size-4" />
        {textoVolver}
      </Link>
    </Card>
  );
}
