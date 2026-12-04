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

const esquemaEntorno = z.object({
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
