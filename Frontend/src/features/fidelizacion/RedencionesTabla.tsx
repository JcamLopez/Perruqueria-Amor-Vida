import { Link } from 'react-router-dom';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { PERMISOS } from '../../config/permisos';
import { usePermiso } from '../../hooks/usePermiso';
import type { Redencion } from '../../types/fidelizacion.types';
import { formatearFechaHora } from '../../utils/fechas';

interface RedencionesTablaProps {
  redenciones: Redencion[];
  // En la ficha de un propietario el cliente ya se sabe.
  mostrarCliente?: boolean;
}

export function RedencionesTabla({ redenciones, mostrarCliente = true }: RedencionesTablaProps) {
  const verPropietarios = usePermiso(PERMISOS.propietariosGestionar);

  const columnas: ColumnaTabla<Redencion>[] = [
    { clave: 'fecha', encabezado: 'Fecha', celda: (r) => formatearFechaHora(r.fechaRedencion), ocultarEnMovil: true },
    {
      clave: 'premio',
      encabezado: 'Premio',
      celda: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.campana.recompensa}</span>
          <span className="text-xs text-texto-suave">{r.campana.titulo}</span>
        </span>
      ),
    },
    ...(mostrarCliente
      ? [
          {
            clave: 'cliente',
            encabezado: 'Cliente',
            celda: (r: Redencion) =>
              verPropietarios ? (
                <Link to={`/panel/propietarios/${r.propietario.id}`} className="font-medium text-marca-700 hover:underline">
                  {r.propietario.nombreCompleto}
                </Link>
              ) : (
                r.propietario.nombreCompleto
              ),
          },
        ]
      : []),
    { clave: 'periodo', encabezado: 'Periodo', celda: (r) => <span className="tabular-nums">{r.periodoClave}</span> },
    { clave: 'entregadoPor', encabezado: 'Entregó', celda: (r) => r.entregadoPor.nombreCompleto },
  ];

  return (
    <Table
      etiquetaTabla="Premios entregados"
      filas={redenciones}
      columnas={columnas}
      obtenerClave={(r) => r.id}
      tituloMovil={(r) => formatearFechaHora(r.fechaRedencion)}
    />
  );
}
