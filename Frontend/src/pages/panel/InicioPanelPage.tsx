import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MetaPrivada } from '../../components/MetaPrivada';
import { Card } from '../../components/ui/Card';
import { filtrarNavegacion } from '../../config/navegacion';
import { useAuth } from '../../hooks/useAuth';

function saludoSegunHora(fecha: Date): string {
  const hora = fecha.getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function InicioPanelPage() {
  const { usuario, tienePermiso } = useAuth();
  const { disponibles, proximos } = filtrarNavegacion(tienePermiso);
  const accesos = disponibles.filter((item) => item.ruta !== '/panel/inicio');
  const primerNombre = usuario?.nombreCompleto.trim().split(/\s+/)[0] ?? '';

  return (
    <>
      <MetaPrivada titulo="Inicio" />

      <section className="mb-8 flex flex-col gap-3">
        <div aria-hidden className="costura w-20" />
        <h1 className="text-2xl font-bold text-texto">
          {saludoSegunHora(new Date())}, {primerNombre}
        </h1>
        <p className="max-w-xl text-texto-suave">
          Entraste como <span className="font-medium text-texto">{usuario?.rol.nombre}</span>. Estos son los módulos
          que tu rol puede usar hoy.
        </p>
      </section>

      {accesos.length > 0 ? (
        <section aria-labelledby="titulo-accesos" className="mb-10">
          <h2 id="titulo-accesos" className="mb-3 text-base font-semibold text-texto">
            Accesos rápidos
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {accesos.map((item) => (
              <li key={item.ruta}>
                <Link
                  to={item.ruta}
                  className="group flex h-full items-center gap-4 rounded-tarjeta border border-borde bg-superficie p-4 transition-colors hover:border-marca-100 hover:bg-marca-50/50"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-marca-50 text-marca-700">
                    <item.icono aria-hidden className="size-5" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-semibold text-texto">{item.etiqueta}</span>
                    <span className="text-xs text-texto-suave">{item.descripcion}</span>
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="size-5 shrink-0 text-texto-suave transition-transform group-hover:translate-x-0.5 group-hover:text-marca-700"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <Card className="mb-10 max-w-xl p-5">
          <p className="text-texto">
            Por ahora tu rol no tiene módulos habilitados en el panel. Los módulos de atención y ventas se irán
            activando aquí a medida que estén listos.
          </p>
        </Card>
      )}

      {proximos.length > 0 && (
        <section aria-labelledby="titulo-proximos-inicio">
          <h2 id="titulo-proximos-inicio" className="mb-1 text-base font-semibold text-texto">
            En construcción
          </h2>
          <p className="mb-3 text-sm text-texto-suave">Tu rol tendrá acceso a estos módulos cuando estén listos.</p>
          <ul className="flex flex-wrap gap-2">
            {proximos.map((item) => (
              <li
                key={item.ruta}
                className="flex items-center gap-2 rounded-full border border-dashed border-borde bg-superficie px-3 py-1.5 text-sm text-texto-suave"
              >
                <item.icono aria-hidden className="size-4 opacity-70" />
                {item.etiqueta}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
