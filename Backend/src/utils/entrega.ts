import type { Response } from 'express';
import type { ArchivoUbicado } from '../services/almacenamiento.service.js';

// Envía un archivo privado (del disco o ya descargado) conservando los encabezados que puso el controlador.
export function enviarArchivoPrivado(res: Response, archivo: ArchivoUbicado): void {
  if ('rutaAbsoluta' in archivo) {
    res.sendFile(archivo.rutaAbsoluta, { cacheControl: false, lastModified: false, etag: false });
    return;
  }
  // res.end no calcula ETag, igual que la entrega desde disco.
  res.setHeader('Content-Length', archivo.contenido.length);
  res.end(archivo.contenido);
}
