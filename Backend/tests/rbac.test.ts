import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import {
  crearAdministrador,
  crearCatalogoBase,
  crearRol,
  crearUsuario,
  iniciarSesion,
  limpiarBaseDeDatos,
} from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Middleware RBAC (requerirPermiso)', () => {
  it('permite el acceso cuando el usuario tiene el permiso requerido', async () => {
    const ids = await crearCatalogoBase();
    await crearAdministrador(ids);
    const cookie = await iniciarSesion(app, 'admin@prueba.test');

    const respuesta = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(respuesta.status).toBe(200);
  });

  it('responde 403 cuando el usuario no tiene el permiso requerido', async () => {
    const ids = await crearCatalogoBase();
    const rol = await crearRol({ nombre: 'Recepcionista', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'recepcion@prueba.test' });
    const cookie = await iniciarSesion(app, 'recepcion@prueba.test');

    const respuesta = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(respuesta.status).toBe(403);
    expect(respuesta.body.codigo).toBe('SIN_PERMISO');

    const permisos = await request(app).get('/api/permisos').set('Cookie', cookie);
    expect(permisos.status).toBe(403);
  });

  it('responde 401 sin sesión en rutas protegidas', async () => {
    const respuesta = await request(app).get('/api/usuarios');
    expect(respuesta.status).toBe(401);
  });

  it('bloquea de inmediato cuando se revoca el permiso del rol', async () => {
    const ids = await crearCatalogoBase();
    const { rol } = await crearAdministrador(ids);
    const cookie = await iniciarSesion(app, 'admin@prueba.test');

    const antes = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(antes.status).toBe(200);

    await prisma.rolPermiso.deleteMany({ where: { rolId: rol.id } });

    const despues = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(despues.status).toBe(403);
  });

  it('bloquea de inmediato cuando el usuario es desactivado', async () => {
    const ids = await crearCatalogoBase();
    const { usuario } = await crearAdministrador(ids);
    const cookie = await iniciarSesion(app, 'admin@prueba.test');

    await prisma.usuario.update({ where: { id: usuario.id }, data: { activo: false } });

    const respuesta = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(respuesta.status).toBe(401);
  });
});
