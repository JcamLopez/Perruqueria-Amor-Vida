// Validación y análisis de enlaces externos (redes sociales y videos).

export type RedSocial = 'instagram' | 'facebook' | 'tiktok';
export type PlataformaVideo = 'YOUTUBE' | 'INSTAGRAM' | 'TIKTOK';

const DOMINIOS_RED: Readonly<Record<RedSocial, readonly string[]>> = {
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.com'],
  tiktok: ['tiktok.com'],
};

// URL https válida o null (rechaza http, javascript:, data:, credenciales embebidas, etc.).
function leerHttps(valor: string): URL | null {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  return url;
}

// El host es el dominio o un subdominio suyo (www.instagram.com, m.facebook.com…).
function perteneceA(host: string, dominios: readonly string[]): boolean {
  const limpio = host.toLowerCase();
  return dominios.some((dominio) => limpio === dominio || limpio.endsWith(`.${dominio}`));
}

export function esEnlaceDeRed(valor: string, red: RedSocial): boolean {
  const url = leerHttps(valor);
  return url !== null && perteneceA(url.hostname, DOMINIOS_RED[red]);
}

export interface VideoAnalizado {
  plataforma: PlataformaVideo;
  // Solo YouTube: identificador del video y si es un Short (vertical).
  youtubeId: string | null;
  vertical: boolean;
}

const ID_YOUTUBE = /^[\w-]{11}$/;

// Reconoce enlaces de YouTube (videos y Shorts), Instagram Reels y TikTok. Devuelve null si no es válido.
export function analizarEnlaceVideo(valor: string): VideoAnalizado | null {
  const url = leerHttps(valor);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  const partes = url.pathname.split('/').filter(Boolean);

  if (perteneceA(host, ['youtube.com'])) {
    if (partes[0] === 'watch') {
      const id = url.searchParams.get('v') ?? '';
      return ID_YOUTUBE.test(id) ? { plataforma: 'YOUTUBE', youtubeId: id, vertical: false } : null;
    }
    if (partes[0] === 'shorts' && ID_YOUTUBE.test(partes[1] ?? '')) {
      return { plataforma: 'YOUTUBE', youtubeId: partes[1] ?? null, vertical: true };
    }
    return null;
  }
  if (host === 'youtu.be') {
    return ID_YOUTUBE.test(partes[0] ?? '') ? { plataforma: 'YOUTUBE', youtubeId: partes[0] ?? null, vertical: false } : null;
  }
  if (perteneceA(host, ['instagram.com'])) {
    const esReel = (partes[0] === 'reel' || partes[0] === 'reels') && /^[\w-]+$/.test(partes[1] ?? '');
    return esReel ? { plataforma: 'INSTAGRAM', youtubeId: null, vertical: true } : null;
  }
  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    return /^[\w-]+$/.test(partes[0] ?? '') ? { plataforma: 'TIKTOK', youtubeId: null, vertical: true } : null;
  }
  if (perteneceA(host, ['tiktok.com'])) {
    const esVideo = (partes[0] ?? '').startsWith('@') && partes[1] === 'video' && /^\d+$/.test(partes[2] ?? '');
    return esVideo ? { plataforma: 'TIKTOK', youtubeId: null, vertical: true } : null;
  }
  return null;
}
