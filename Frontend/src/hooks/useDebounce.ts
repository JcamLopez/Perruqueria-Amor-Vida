import { useEffect, useState } from 'react';

// Devuelve el valor después de que deja de cambiar durante `espera` milisegundos.
export function useDebounce<T>(valor: T, espera = 300): T {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const temporizador = window.setTimeout(() => setDiferido(valor), espera);
    return () => window.clearTimeout(temporizador);
  }, [valor, espera]);
  return diferido;
}
