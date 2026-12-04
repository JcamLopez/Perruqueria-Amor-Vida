import { TriangleAlert } from 'lucide-react';

interface AlertaBravoProps {
  notasManejo: string | null;
}

// Franja de seguridad de la ficha (RF-03): el aviso y las notas de manejo en un solo lugar.
export function AlertaBravo({ notasManejo }: AlertaBravoProps) {
  return (
    <section
      role="alert"
      aria-label="Alerta de comportamiento"
      className="flex gap-3 rounded-tarjeta border-2 border-peligro bg-peligro-50 p-4 sm:items-start sm:gap-4 sm:p-5"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-peligro text-white sm:size-12">
        <TriangleAlert aria-hidden className="size-5 sm:size-6" />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-marca text-base font-bold text-peligro sm:text-lg">
          Mascota brava: manipular con precaución
        </p>
        {notasManejo ? (
          <p className="text-sm whitespace-pre-line text-red-900">{notasManejo}</p>
        ) : (
          <p className="text-sm text-red-900">
            No hay notas de manejo. Agrégalas al editar la ficha para orientar a quien la atienda.
          </p>
        )}
      </div>
    </section>
  );
}
