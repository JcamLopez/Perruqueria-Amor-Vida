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
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173')
    .transform((valor) => valor.split(',').map((origen) => origen.trim()).filter(Boolean)),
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
