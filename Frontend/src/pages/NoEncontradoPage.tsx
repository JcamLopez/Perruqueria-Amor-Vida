import { Link } from 'react-router-dom';
import { MetaPrivada } from '../components/MetaPrivada';
import { clasesBoton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';

interface NoEncontradoPageProps {
  dentroDelPanel?: boolean;
}

export function NoEncontradoPage({ dentroDelPanel = false }: NoEncontradoPageProps) {
  return (
    <div className={cn(!dentroDelPanel && 'flex min-h-dvh items-center justify-center bg-fondo p-4')}>
      <MetaPrivada titulo="Página no encontrada" />
      <Card className="mx-auto flex max-w-lg flex-col items-start gap-4 p-6 sm:p-8">
        <div aria-hidden className="costura w-24" />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-bold text-texto">Esta página no existe</h1>
          <p className="text-texto-suave">
            Revisa la dirección o vuelve al inicio del panel para elegir un módulo.
          </p>
        </div>
        <Link to="/panel" className={clasesBoton('secundario')}>
          Ir al inicio del panel
        </Link>
      </Card>
    </div>
  );
}
