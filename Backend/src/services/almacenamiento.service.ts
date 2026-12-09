import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { extname, join, relative, sep } from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { AlmacenamientoError } from '../errors/almacenamiento.error.js';
import { resolverRutaConfinada } from '../utils/archivos.js';

// Almacén central de archivos subidos. Los servicios validan el contenido antes de llegar aquí.
// - Local: escribe en UPLOADS_DIR; la referencia que se guarda en la BD es el nombre del archivo.
// - Nube: sube a Cloudinary; la referencia es la URL segura. Los privados son "authenticated".

export interface CredencialesCloudinary {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

// Dónde está un archivo privado listo para entregarse: en disco o ya descargado en memoria.
export type ArchivoUbicado = { rutaAbsoluta: string } | { contenido: Buffer };

export interface Almacenamiento {
  guardar(carpeta: string, nombre: string, contenido: Buffer): Promise<string>;
  eliminar(carpeta: string, referencia: string | null): Promise<void>;
  // null si el archivo no existe.
  ubicar(carpeta: string, referencia: string): Promise<ArchivoUbicado | null>;
}

type TipoRecurso = 'image' | 'raw';
type TipoEntrega = 'upload' | 'authenticated';

const CARPETA_NUBE = 'perruqueria';
const VIGENCIA_DESCARGA_SEGUNDOS = 60;

export function crearAlmacenamientoLocal(): Almacenamiento {
  return {
    async guardar(carpeta, nombre, contenido) {
      await mkdir(carpeta, { recursive: true });
      await writeFile(join(carpeta, nombre), contenido, { flag: 'wx' });
      return nombre;
    },
    // Solo se borra si el nombre queda confinado en la carpeta.
    async eliminar(carpeta, referencia) {
      const ruta = referencia ? resolverRutaConfinada(carpeta, referencia) : null;
      if (ruta) {
        await rm(ruta, { force: true });
      }
    },
    async ubicar(carpeta, referencia) {
      const ruta = resolverRutaConfinada(carpeta, referencia);
      return ruta && existsSync(ruta) ? { rutaAbsoluta: ruta } : null;
    },
  };
}

export const esUrlAbsoluta = (referencia: string): boolean => /^https?:\/\//i.test(referencia);

export interface RecursoNube {
  publicId: string;
  recurso: TipoRecurso;
  entrega: TipoEntrega;
}

// Obtiene el identificador del recurso a partir de la URL guardada:
// https://res.cloudinary.com/<nube>/<image|raw>/<upload|authenticated>/[s--firma--/][v123/]<public_id>[.ext]
export function leerUrlCloudinary(url: string, cloudName: string): RecursoNube | null {
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, pathname } = new URL(url);
  const [nube, recurso, entrega, ...resto] = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (protocol !== 'https:' || hostname !== 'res.cloudinary.com' || nube !== cloudName) return null;
  if ((recurso !== 'image' && recurso !== 'raw') || (entrega !== 'upload' && entrega !== 'authenticated')) return null;
  if (resto[0]?.startsWith('s--')) resto.shift();
  if (/^v\d+$/.test(resto[0] ?? '')) resto.shift();
  const ruta = resto.join('/');
  // En "raw" la extensión hace parte del identificador; en las imágenes no.
  const publicId = recurso === 'raw' ? ruta : ruta.slice(0, ruta.length - extname(ruta).length);
  return publicId.startsWith(`${CARPETA_NUBE}/`) ? { publicId, recurso, entrega } : null;
}

export function crearAlmacenamientoNube(
  { cloudName, apiKey, apiSecret }: CredencialesCloudinary,
  raiz: string,
): Almacenamiento {
  const credenciales = { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true };
  // Referencias sin URL (guardadas antes de usar la nube) se atienden en disco.
  const local = crearAlmacenamientoLocal();

  // "uploads/privado/consentimientos" → "perruqueria/privado/consentimientos".
  const carpetaNube = (carpeta: string) => `${CARPETA_NUBE}/${relative(raiz, carpeta).split(sep).join('/')}`;
  const esPrivada = (carpeta: string) => relative(raiz, carpeta).split(sep)[0] === 'privado';

  // Solo se opera sobre recursos de nuestra nube que estén en la carpeta esperada.
  function recursoDe(carpeta: string, url: string): RecursoNube | null {
    const recurso = leerUrlCloudinary(url, cloudName);
    return recurso?.publicId.startsWith(`${carpetaNube(carpeta)}/`) ? recurso : null;
  }

  return {
    async guardar(carpeta, nombre, contenido) {
      const privada = esPrivada(carpeta);
      const recurso: TipoRecurso = extname(nombre).toLowerCase() === '.pdf' ? 'raw' : 'image';
      const publicId = recurso === 'raw' ? nombre : nombre.slice(0, nombre.length - extname(nombre).length);
      const url = await new Promise<string>((resolver, rechazar) => {
        cloudinary.uploader
          .upload_stream(
            {
              ...credenciales,
              public_id: `${carpetaNube(carpeta)}/${publicId}`,
              resource_type: recurso,
              type: privada ? 'authenticated' : 'upload',
              overwrite: false,
            },
            (error, resultado) => {
              if (error || !resultado) rechazar(new AlmacenamientoError());
              else resolver(resultado.secure_url);
            },
          )
          .end(contenido);
      });
      // La firma de entrega no se guarda: la URL privada de la BD no abre el archivo por sí sola.
      return privada ? url.replace(/\/s--[^/]+--\//, '/') : url;
    },

    async eliminar(carpeta, referencia) {
      if (!referencia || !esUrlAbsoluta(referencia)) return local.eliminar(carpeta, referencia);
      const recurso = recursoDe(carpeta, referencia);
      if (!recurso) return;
      await new Promise<void>((resolver, rechazar) => {
        void cloudinary.uploader.destroy(
          recurso.publicId,
          { ...credenciales, resource_type: recurso.recurso, type: recurso.entrega, invalidate: true },
          (error: unknown) => {
            if (error) rechazar(new AlmacenamientoError());
            else resolver();
          },
        );
      });
    },

    // El servidor descarga el privado con una URL firmada y de corta duración; nunca llega al navegador.
    async ubicar(carpeta, referencia) {
      if (!esUrlAbsoluta(referencia)) return local.ubicar(carpeta, referencia);
      const recurso = recursoDe(carpeta, referencia);
      if (!recurso) return null;
      const formato = recurso.recurso === 'raw' ? '' : extname(new URL(referencia).pathname).slice(1);
      const urlFirmada = cloudinary.utils.private_download_url(recurso.publicId, formato, {
        ...credenciales,
        resource_type: recurso.recurso,
        type: recurso.entrega,
        expires_at: Math.floor(Date.now() / 1000) + VIGENCIA_DESCARGA_SEGUNDOS,
      });
      const respuesta = await fetch(urlFirmada).catch(() => {
        throw new AlmacenamientoError();
      });
      if (respuesta.status === 404) return null;
      if (!respuesta.ok) throw new AlmacenamientoError();
      return { contenido: Buffer.from(await respuesta.arrayBuffer()) };
    },
  };
}

const credencialesConfiguradas = (): CredencialesCloudinary | null => {
  const { NODE_ENV, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;
  // Las pruebas nunca tocan la nube, aunque las variables existan en la máquina.
  if (NODE_ENV === 'test' || !CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return null;
  return { cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY, apiSecret: CLOUDINARY_API_SECRET };
};

const credenciales = credencialesConfiguradas();

export const almacenamiento: Almacenamiento = credenciales
  ? crearAlmacenamientoNube(credenciales, env.UPLOADS_DIR)
  : crearAlmacenamientoLocal();
