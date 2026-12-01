import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

describe('GET /api/health', () => {
  it('responde 200 con el estado operativo de la API', async () => {
    const respuesta = await request(app).get('/api/health');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.ok).toBe(true);
    expect(respuesta.body.mensaje).toBe('API operativa');
  });

  it('responde 404 con formato de error uniforme para rutas inexistentes', async () => {
    const respuesta = await request(app).get('/api/ruta-inexistente');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.ok).toBe(false);
    expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');
  });
});
