import { Eye, Pencil, Power } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BadgeEstado } from '../../components/ui/Badge';
import { Button, clasesBoton } from '../../components/ui/Button';
import { Table, type ColumnaTabla } from '../../components/ui/Table';
import { ETIQUETAS_TEMPERAMENTO } from '../../config/mascotas';
import type { Mascota } from '../../types/mascotas.types';
import { BadgeBravo, BadgeConsentimiento, IconoEspecie } from './BadgesMascota';
import { FotoMascota } from './FotoMascota';
import { textoEdad } from './textoEdad';

interface MascotasTablaProps {
  mascotas: Mascota[];
  onEditar: (mascota: Mascota) => void;
  onCambiarEstado: (mascota: Mascota) => void;
}

// Nombre con su alerta y, debajo, temperamento y edad (se usa en la tabla y como título de la tarjeta móvil).
function NombreMascota({ mascota }: { mascota: Mascota }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <FotoMascota mascota={mascota} />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <IconoEspecie especie={mascota.especie} className="text-texto-suave" />
          <Link to={`/panel/mascotas/${mascota.id}`} className="font-semibold text-texto hover:text-marca-700">
            {mascota.nombre}
          </Link>
          {mascota.esBravo && <BadgeBravo />}
        </span>
        <span className="text-xs font-normal text-texto-suave">
          {ETIQUETAS_TEMPERAMENTO[mascota.temperamento]}, {textoEdad(mascota).toLowerCase()}
        </span>
      </span>
    </span>
  );
}

export function MascotasTabla({ mascotas, onEditar, onCambiarEstado }: MascotasTablaProps) {
  const columnas: ColumnaTabla<Mascota>[] = [
    {
      clave: 'nombre',
      encabezado: 'Mascota',
      celda: (mascota) => <NombreMascota mascota={mascota} />,
      ocultarEnMovil: true,
    },
    {
      clave: 'propietario',
      encabezado: 'Propietario',
      celda: (mascota) => (
        <span className="flex flex-col">
          <span className="whitespace-nowrap">{mascota.propietario.nombreCompleto}</span>
          <span className="text-xs text-texto-suave">{mascota.propietario.documento}</span>
        </span>
      ),
    },
    {
      clave: 'consentimiento',
      encabezado: 'Consentimiento',
      celda: (mascota) => <BadgeConsentimiento consentimiento={mascota.consentimiento} />,
    },
    { clave: 'estado', encabezado: 'Estado', celda: (mascota) => <BadgeEstado activo={mascota.activo} /> },
  ];

  return (
    <Table
      etiquetaTabla="Mascotas"
      filas={mascotas}
      columnas={columnas}
      obtenerClave={(mascota) => mascota.id}
      tituloMovil={(mascota) => <NombreMascota mascota={mascota} />}
      resaltarFila={(mascota) => (mascota.esBravo ? 'peligro' : undefined)}
      acciones={(mascota) => {
        const accionEstado = mascota.activo ? 'Desactivar' : 'Activar';
        return (
          <>
            <Link
              to={`/panel/mascotas/${mascota.id}`}
              className={clasesBoton('fantasma', 'sm')}
              aria-label={`Ver ficha de ${mascota.nombre}`}
            >
              <Eye aria-hidden className="size-4" />
              Ficha
            </Link>
            {/* En escritorio estas acciones quedan solo con icono; en las tarjetas móviles llevan texto. */}
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Pencil aria-hidden className="size-4" />}
              onClick={() => onEditar(mascota)}
              aria-label={`Editar a ${mascota.nombre}`}
              title="Editar"
            >
              <span className="md:sr-only">Editar</span>
            </Button>
            <Button
              variante="fantasma"
              tamano="sm"
              icono={<Power aria-hidden className="size-4" />}
              onClick={() => onCambiarEstado(mascota)}
              aria-label={`${accionEstado} a ${mascota.nombre}`}
              title={accionEstado}
            >
              <span className="md:sr-only">{accionEstado}</span>
            </Button>
          </>
        );
      }}
    />
  );
}
