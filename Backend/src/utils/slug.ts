// "¿Cómo bañar a tu gato?" → "como-banar-a-tu-gato".
export function generarSlug(texto: string): string {
  const slug = texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 140)
    .replace(/^-+|-+$/g, '');
  return slug || 'noticia';
}
