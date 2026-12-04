import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const raizBackend = fileURLToPath(new URL('.', import.meta.url));
const archivoEntornoTest = resolve(raizBackend, '.env.test');

// Carga la BD de pruebas aislada (no se sobrescriben variables ya definidas en el entorno).
if (existsSync(archivoEntornoTest)) {
  process.loadEnvFile(archivoEntornoTest);
}

// Los archivos subidos en pruebas van a una carpeta temporal, nunca a Backend/uploads.
process.env.UPLOADS_DIR ??= join(tmpdir(), 'perruqueria-amor-vida-pruebas', 'uploads');

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Todos los archivos comparten la misma BD de pruebas: se ejecutan en serie para evitar interferencias.
    fileParallelism: false,
  },
});
