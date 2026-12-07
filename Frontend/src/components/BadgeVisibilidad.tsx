import { Globe, Lock } from 'lucide-react';
import { Badge } from './ui/Badge';

// Indica si el elemento se muestra en la página pública.
export function BadgeVisibilidad({ visiblePublico }: { visiblePublico: boolean }) {
  return visiblePublico ? (
    <Badge tono="marca" icono={<Globe aria-hidden className="size-3.5" />}>
      Público
    </Badge>
  ) : (
    <Badge tono="neutro" icono={<Lock aria-hidden className="size-3.5" />}>
      Privado
    </Badge>
  );
}
