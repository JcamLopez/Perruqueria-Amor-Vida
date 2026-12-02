import jwt from 'jsonwebtoken';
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
  NOMBRE_COOKIE,
  PASSWORD_PRUEBA,
} from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

function obtenerSetCookie(respuesta: request.Response): string[] {
  return ([] as string[]).concat(respuesta.headers['set-cookie'] ?? []);
}

describe('POST /api/auth/login', () => {
  it('inicia sesión con cookie HttpOnly y no expone el token ni el hash en el body', async () => {
    const ids = await crearCatalogoBase();
    const rol = await crearRol({ nombre: 'Recepcionista', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'ana@prueba.test', nombreCompleto: 'Ana Pérez' });

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'ana@prueba.test', password: PASSWORD_PRUEBA });

    expect(respuesta.status).toBe(200);

    const cookie = obtenerSetCookie(respuesta).find((valor) => valor.startsWith(`${NOMBRE_COOKIE}=`));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=28800/);

    expect(Object.keys(respuesta.body).sort()).toEqual(['permisos', 'usuario']);
    expect(respuesta.body.usuario.correo).toBe('ana@prueba.test');
    expect(respuesta.body.usuario.rol.nombre).toBe('Recepcionista');
    expect(respuesta.body.permisos).toEqual(['catalogo.ver']);

    const texto = JSON.stringify(respuesta.body);
    expect(texto).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect(texto).not.toContain(cookie?.split('=')[1]?.split(';')[0] ?? '---');
  });

  it('rechaza una contraseña incorrecta con 401', async () => {
    const ids = await crearCatalogoBase();
    const rol = await crearRol({ nombre: 'Recepcionista', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'ana@prueba.test' });

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'ana@prueba.test', password: 'contrasena-equivocada' });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('NO_AUTORIZADO');
    expect(obtenerSetCookie(respuesta).some((valor) => valor.startsWith(`${NOMBRE_COOKIE}=`) && !valor.includes('Expires=Thu, 01 Jan 1970'))).toBe(false);
  });

  it('rechaza un usuario inactivo con 401', async () => {
    const ids = await crearCatalogoBase();
    const rol = await crearRol({ nombre: 'Recepcionista', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'inactivo@prueba.test', activo: false });

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'inactivo@prueba.test', password: PASSWORD_PRUEBA });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.mensaje).toMatch(/desactivada/);
  });

  it('rechaza un usuario cuyo rol está inactivo con 401', async () => {
    const rol = await crearRol({ nombre: 'Rol apagado', activo: false });
    await crearUsuario({ rolId: rol.id, correo: 'rol@prueba.test' });

    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'rol@prueba.test', password: PASSWORD_PRUEBA });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.mensaje).toMatch(/rol está desactivado/);
  });

  it('valida el correo con Zod y responde 400', async () => {
    const respuesta = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'no-es-correo', password: PASSWORD_PRUEBA });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('VALIDACION');
  });
});

describe('POST /api/auth/logout', () => {
  it('limpia la cookie de sesión', async () => {
    const respuesta = await request(app).post('/api/auth/logout');

    expect(respuesta.status).toBe(200);
    const cookie = obtenerSetCookie(respuesta).find((valor) => valor.startsWith(`${NOMBRE_COOKIE}=`));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/^sesion_amor_vida=;/);
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(cookie).toMatch(/HttpOnly/i);
  });
});

describe('GET /api/auth/me', () => {
  it('responde 401 sin cookie', async () => {
    const respuesta = await request(app).get('/api/auth/me');
    expect(respuesta.status).toBe(401);
  });

  it('responde 401 con una cookie que no es un JWT válido', async () => {
    const respuesta = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${NOMBRE_COOKIE}=esto-no-es-un-jwt`);
    expect(respuesta.status).toBe(401);
  });

  it('responde 401 con un token firmado con otra clave', async () => {
    const ids = await crearCatalogoBase();
    const { usuario } = await crearAdministrador(ids);
    const falso = jwt.sign({ sub: String(usuario.id) }, 'otra-clave-distinta-de-treinta-y-dos-caracteres', {
      algorithm: 'HS256',
    });

    const respuesta = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${NOMBRE_COOKIE}=${falso}`);
    expect(respuesta.status).toBe(401);
  });

  it('devuelve perfil y permisos vigentes con una cookie válida', async () => {
    const ids = await crearCatalogoBase();
    await crearAdministrador(ids);
    const cookie = await iniciarSesion(app, 'admin@prueba.test');

    const respuesta = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.usuario.correo).toBe('admin@prueba.test');
    expect(respuesta.body.usuario.rol.esSistema).toBe(true);
    expect(respuesta.body.permisos).toEqual(
      expect.arrayContaining(['roles.gestionar', 'usuarios.gestionar', 'catalogo.ver']),
    );
    expect(JSON.stringify(respuesta.body)).not.toMatch(/passwordHash/);
  });

  it('responde 401 si el usuario se desactiva después de iniciar sesión', async () => {
    const ids = await crearCatalogoBase();
    const { usuario } = await crearAdministrador(ids);
    const cookie = await iniciarSesion(app, 'admin@prueba.test');

    await prisma.usuario.update({ where: { id: usuario.id }, data: { activo: false } });

    const respuesta = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(respuesta.status).toBe(401);
  });
});
