import type { ReactNode } from 'react';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Spinner } from './ui/Spinner';

interface EstadoConsultaProps {
  cargando: boolean;
  error: string | null;
  vacio: boolean;
  textoCargando: string;
  mensajeVacio: ReactNode;
  onReintentar: () => void;
  children: ReactNode;
}

// Resuelve los estados de carga, error y vacío de un listado antes de mostrar su contenido.
export function EstadoConsulta({
  cargando,
  error,
  vacio,
  textoCargando,
  mensajeVacio,
  onReintentar,
  children,
}: EstadoConsultaProps) {
  if (cargando) {
    return (
      <Card className="flex items-center justify-center gap-3 p-10 text-texto-suave">
        <Spinner etiqueta={textoCargando} />
        {textoCargando}…
      </Card>
    );
  }
  if (error) {
    return (
      <Alert tono="error" titulo="No se pudo cargar la información">
        <p>{error}</p>
        <Button variante="secundario" tamano="sm" className="mt-3" onClick={onReintentar}>
          Reintentar
        </Button>
      </Alert>
    );
  }
  if (vacio) {
    return <Card className="p-8 text-texto-suave">{mensajeVacio}</Card>;
  }
  return <>{children}</>;
}
