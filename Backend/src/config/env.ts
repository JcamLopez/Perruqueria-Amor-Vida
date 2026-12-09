import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const raizBackend = fileURLToPath(new URL('../..', import.meta.url));
const archivoEntorno = resolve(raizBackend, '.env');

// En producción las variables llegan del entorno del servidor; .env solo es un apoyo local.
// En pruebas se usa .env.test (cargado por vitest.config.ts), nunca .env.
if (process.env.NODE_ENV !== 'test' && existsSync(archivoEntorno)) {
  process.loadEnvFile(archivoEntorno);
}

const opcional = z
  .string()
  .trim()
  .transform((valor) => valor || undefined)
  .optional();

const CLAVES_CLOUDINARY = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as const;

export const esquemaEntorno = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'], {
      error: 'NODE_ENV debe ser development, test o production',
    })
    .default('development'),
  PORT: z.coerce
    .number({ error: 'PORT debe ser un número' })
    .int('PORT debe ser un entero')
    .positive('PORT debe ser mayor que cero')
    .default(3000),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL es obligatoria' })
    .startsWith('mysql://', { error: 'DATABASE_URL debe iniciar con mysql://' }),
  FRONTEND_URL: z.url({ error: 'FRONTEND_URL debe ser una URL válida (p. ej. http://localhost:5173)' }),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET es obligatoria' })
    .min(32, { error: 'JWT_SECRET debe tener al menos 32 caracteres' }),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+(s|m|h|d)$/, { error: 'JWT_EXPIRES_IN debe tener formato como 900s, 30m, 8h o 7d' })
    .default('8h'),
  // Carpeta raíz de archivos subidos. Si no se define, se usa Backend/uploads.
  UPLOADS_DIR: z
    .string()
    .trim()
    .min(1, { error: 'UPLOADS_DIR no puede estar vacía' })
    .transform((ruta) => resolve(raizBackend, ruta))
    .default(resolve(raizBackend, 'uploads')),
  // Almacenamiento en la nube (opcional). Sin ellas, los archivos se guardan en UPLOADS_DIR.
  CLOUDINARY_CLOUD_NAME: opcional,
  CLOUDINARY_API_KEY: opcional,
  CLOUDINARY_API_SECRET: opcional,
}).superRefine((valores, contexto) => {
  const faltantes = CLAVES_CLOUDINARY.filter((clave) => !valores[clave]);
  if (faltantes.length === 0 || faltantes.length === CLAVES_CLOUDINARY.length) return;
  for (const clave of faltantes) {
    contexto.addIssue({ code: 'custom', path: [clave], message: 'Define las tres variables de Cloudinary o ninguna' });
  }
});

const resultado = esquemaEntorno.safeParse(process.env);

if (!resultado.success) {
  const detalles = resultado.error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Configuración de entorno inválida:\n${detalles}`);
}

export const env = resultado.data;
export type Env = typeof env;
