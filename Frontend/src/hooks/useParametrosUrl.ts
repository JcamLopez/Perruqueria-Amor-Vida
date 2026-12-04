import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from './useDebounce';

type Cambios = Record<string, string | number | boolean | undefined | null>;

// Lee y escribe filtros de listado en la URL (?q=&pagina=…), para que "atrás" y los enlaces funcionen.
export function useParametrosUrl() {
  const [parametros, setParametros] = useSearchParams();

  // Cualquier cambio de filtro vuelve a la página 1, salvo que se cambie la página misma.
  const actualizar = useCallback(
    (cambios: Cambios, opciones: { reemplazar?: boolean } = {}) => {
      setParametros(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          for (const [clave, valor] of Object.entries(cambios)) {
            if (valor === undefined || valor === null || valor === '') nuevos.delete(clave);
            else nuevos.set(clave, String(valor));
          }
          if (!('pagina' in cambios)) nuevos.delete('pagina');
          return nuevos;
        },
        { replace: opciones.reemplazar ?? false },
      );
    },
    [setParametros],
  );

  const texto = (clave: string): string => parametros.get(clave) ?? '';

  const entero = (clave: string, porDefecto?: number): number | undefined => {
    const valor = Number(parametros.get(clave));
    return Number.isInteger(valor) && valor > 0 ? valor : porDefecto;
  };

  const booleano = (clave: string): boolean | undefined => {
    const valor = parametros.get(clave);
    return valor === 'true' ? true : valor === 'false' ? false : undefined;
  };

  return { actualizar, texto, entero, booleano };
}

// Búsqueda con debounce sincronizada con ?q=: el campo responde al instante y la URL (y la consulta) después.
export function useBusquedaUrl(
  valorEnUrl: string,
  actualizar: ReturnType<typeof useParametrosUrl>['actualizar'],
  clave = 'q',
) {
  const [valor, setValor] = useState(valorEnUrl);
  const diferido = useDebounce(valor, 300);

  useEffect(() => {
    if (diferido.trim() !== valorEnUrl) actualizar({ [clave]: diferido.trim() }, { reemplazar: true });
    // Solo reacciona al texto ya diferido, no a cada cambio de la URL.
  }, [diferido]);

  // Si la URL cambia por fuera (botón "atrás"), el campo se sincroniza.
  useEffect(() => {
    if (valorEnUrl !== diferido.trim()) setValor(valorEnUrl);
  }, [valorEnUrl]);

  return [valor, setValor] as const;
}
