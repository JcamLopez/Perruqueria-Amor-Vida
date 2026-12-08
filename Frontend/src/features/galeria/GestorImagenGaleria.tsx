import { GestorImagenPublica, type GestorImagenPublicaProps } from '../../components/GestorImagenPublica';
import { useEliminarImagenGaleria, useSubirImagenGaleria } from '../../hooks/useGaleria';
import type { CampoImagenGaleria } from '../../types/galeria.types';

type GestorImagenGaleriaProps = Omit<GestorImagenPublicaProps, 'onSubir' | 'onQuitar'> & {
  publicacionId: number;
  campo: CampoImagenGaleria;
};

export function GestorImagenGaleria({ publicacionId, campo, ...resto }: GestorImagenGaleriaProps) {
  const subida = useSubirImagenGaleria();
  const eliminacion = useEliminarImagenGaleria();
  return (
    <GestorImagenPublica
      {...resto}
      onSubir={(archivo, alProgresar) => subida.mutateAsync({ id: publicacionId, campo, archivo, alProgresar })}
      onQuitar={() => eliminacion.mutateAsync({ id: publicacionId, campo })}
    />
  );
}
