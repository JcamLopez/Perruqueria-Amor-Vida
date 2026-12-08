// El navegador solo permite abrir pestañas durante el clic: se abre vacía antes de confirmar
// (confirmar o cancelar) y se envía a WhatsApp cuando el servidor responde. null = el navegador la bloqueó.
export function abrirPestanaWhatsapp(): Window | null {
  const pestana = window.open('', '_blank');
  if (pestana) pestana.opener = null;
  return pestana;
}

// Devuelve el enlace si hay que ofrecerlo a mano (ventana bloqueada); null si ya se abrió o no hay número.
export function enviarWhatsapp(pestana: Window | null, enlace: string | null): string | null {
  if (!enlace) {
    pestana?.close();
    return null;
  }
  if (!pestana || pestana.closed) return enlace;
  pestana.location.replace(enlace);
  return null;
}
