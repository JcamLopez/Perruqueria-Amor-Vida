import { HandCoins, ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clasesBoton } from '../../components/ui/Button';
import { PERMISOS } from '../../config/permisos';
import { usePermiso } from '../../hooks/usePermiso';
import type { Orden } from '../../types/ordenes.types';
import { cn } from '../../utils/cn';

interface AccionCobroProps {
  orden: Orden;
  tamano?: 'sm' | 'md';
  className?: string;
}

// "Cobrar orden" en las finalizadas sin cobrar y "Ver recibo" en las cobradas. Solo para quien registra ventas.
export function AccionCobro({ orden, tamano = 'sm', className }: AccionCobroProps) {
  const puedeCobrar = usePermiso(PERMISOS.ventasRegistrar);
  if (!puedeCobrar) return null;

  if (orden.ventaId !== null) {
    return (
      <Link to={`/panel/ventas/${orden.ventaId}`} className={clasesBoton('fantasma', tamano, cn('self-start', className))}>
        <ReceiptText aria-hidden className="size-4" />
        Ver recibo
      </Link>
    );
  }
  if (orden.estado !== 'FINALIZADO') return null;
  return (
    <Link
      to={`/panel/ventas/nueva?orden=${orden.id}`}
      className={clasesBoton(tamano === 'md' ? 'primario' : 'secundario', tamano, cn('self-start', className))}
    >
      <HandCoins aria-hidden className="size-4" />
      Cobrar orden
    </Link>
  );
}
