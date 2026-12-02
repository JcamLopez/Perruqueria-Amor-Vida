interface MetaPrivadaProps {
  titulo: string;
}

// Vistas privadas (/login y /panel/*): título propio y bloqueo de indexación.
// React 19 eleva <title> y <meta> al <head> automáticamente.
export function MetaPrivada({ titulo }: MetaPrivadaProps) {
  return (
    <>
      <title>{`${titulo} · Perruquería Amor y Vida`}</title>
      <meta name="robots" content="noindex, nofollow" />
    </>
  );
}
