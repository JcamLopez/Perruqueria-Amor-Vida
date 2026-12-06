import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clasesBoton } from './ui/Button';
import { Card } from './ui/Card';
import { MetaPrivada } from './MetaPrivada';

export function AccesoDenegado() {
  return (
    <>
      <MetaPrivada titulo="Acceso restringido" />
      <Card className="mx-auto flex max-w-lg flex-col items-start gap-4 p-6 sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-full bg-marca-50 text-marca-700">
          <Lock aria-hidden className="size-5" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-bold text-texto">No tienes acceso a esta sección</h1>
          <p className="text-texto-suave">
            Tu rol no incluye el permiso necesario. Si lo necesitas para tu trabajo, pide a un administrador que lo
            agregue a tu rol.
          </p>
        </div>
        <Link to="/panel" className={clasesBoton('secundario')}>
          Volver al inicio
        </Link>
      </Card>
    </>
  );
}
