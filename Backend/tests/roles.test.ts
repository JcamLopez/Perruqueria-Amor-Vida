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

async function prepararAdmin() {
  const ids = await crearCatalogoBase();
  const { rol } = await crearAdministrador(ids);
  const cookie = await iniciarSesion(app, 'admin@prueba.test');
  return { ids, rolSistema: rol, cookie };
}

describe('GET /api/permisos', () => {
  it('lista el catálogo completo de permisos', async () => {
    const { cookie } = await prepararAdmin();

    const respuesta = await request(app).get('/api/permisos').set('Cookie', cookie);

    expect(respuesta.status).toBe(200);
    const claves = respuesta.body.map((permiso: { clave: string }) => permiso.clave);
    expect(claves).toEqual(expect.arrayContaining(['roles.gestionar', 'usuarios.gestionar', 'catalogo.ver']));
  });
});

describe('CRUD de roles', () => {
  it('crea un rol asignando permisos', async () => {
    const { ids, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/roles')
      .set('Cookie', cookie)
      .send({
        nombre: 'Cajero',
        descripcion: 'Atiende caja',
        permisoIds: [ids['catalogo.ver']],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.nombre).toBe('Cajero');
    expect(respuesta.body.esSistema).toBe(false);
    expect(respuesta.body.permisos.map((p: { clave: string }) => p.clave)).toEqual(['catalogo.ver']);
  });

  it('responde 409 si el nombre del rol ya existe', async () => {
    const { ids, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/roles')
      .set('Cookie', cookie)
      .send({ nombre: 'Administrador', permisoIds: [ids['catalogo.ver']] });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGISTRO_DUPLICADO');
  });

  it('valida que los permisos existan (400)', async () => {
    const { cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/roles')
      .set('Cookie', cookie)
      .send({ nombre: 'Rol inválido', permisoIds: [999999] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('VALIDACION');
  });

  it('edita nombre y permisos de un rol no protegido', async () => {
    const { ids, cookie } = await prepararAdmin();
    const rol = await crearRol({ nombre: 'Peluquero', permisoIds: [ids['catalogo.ver']] });

    const respuesta = await request(app)
      .patch(`/api/roles/${rol.id}`)
      .set('Cookie', cookie)
      .send({ nombre: 'Peluquero Senior', permisoIds: [ids['roles.gestionar']] });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.nombre).toBe('Peluquero Senior');
    expect(respuesta.body.permisos.map((p: { clave: string }) => p.clave)).toEqual(['roles.gestionar']);
  });

  it('devuelve el detalle de un rol y 404 si no existe', async () => {
    const { rolSistema, cookie } = await prepararAdmin();

    const ok = await request(app).get(`/api/roles/${rolSistema.id}`).set('Cookie', cookie);
    expect(ok.status).toBe(200);
    expect(ok.body.permisos.length).toBe(3);

    const noExiste = await request(app).get('/api/roles/999999').set('Cookie', cookie);
    expect(noExiste.status).toBe(404);
  });

  it('impide quitar permisos al rol de sistema (409)', async () => {
    const { ids, rolSistema, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .patch(`/api/roles/${rolSistema.id}`)
      .set('Cookie', cookie)
      .send({ permisoIds: [ids['roles.gestionar']] });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
  });

  it('impide desactivar el rol de sistema (409)', async () => {
    const { rolSistema, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .patch(`/api/roles/${rolSistema.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
  });

  it('impide desactivar un rol que tiene usuarios activos (409)', async () => {
    const { ids, cookie } = await prepararAdmin();
    const rol = await crearRol({ nombre: 'Peluquero', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'pelu@prueba.test' });

    const respuesta = await request(app)
      .patch(`/api/roles/${rol.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.mensaje).toMatch(/1 usuario\(s\) activo\(s\)/);
  });

  it('desactiva un rol sin usuarios activos', async () => {
    const { cookie } = await prepararAdmin();
    const rol = await crearRol({ nombre: 'Temporal' });

    const respuesta = await request(app)
      .patch(`/api/roles/${rol.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.activo).toBe(false);
  });
});

describe('Acceso al listado de roles desde Usuarios', () => {
  it('permite GET /api/roles con usuarios.gestionar pero no crear roles (403)', async () => {
    const { ids } = await prepararAdmin();
    const rol = await crearRol({ nombre: 'Gestor de personal', permisoIds: [ids['usuarios.gestionar']] });
    await crearUsuario({ rolId: rol.id, correo: 'gestor@prueba.test' });
    const cookie = await iniciarSesion(app, 'gestor@prueba.test');

    const listado = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(listado.status).toBe(200);
    expect(listado.body.length).toBeGreaterThanOrEqual(2);

    const creacion = await request(app)
      .post('/api/roles')
      .set('Cookie', cookie)
      .send({ nombre: 'Rol Nuevo', permisoIds: [ids['catalogo.ver']] });
    expect(creacion.status).toBe(403);

    const detalle = await request(app).get(`/api/roles/${rol.id}`).set('Cookie', cookie);
    expect(detalle.status).toBe(403);
  });

  it('niega GET /api/roles sin roles.gestionar ni usuarios.gestionar (403)', async () => {
    const { ids } = await prepararAdmin();
    const rol = await crearRol({ nombre: 'Solo catálogo', permisoIds: [ids['catalogo.ver']] });
    await crearUsuario({ rolId: rol.id, correo: 'catalogo@prueba.test' });
    const cookie = await iniciarSesion(app, 'catalogo@prueba.test');

    const respuesta = await request(app).get('/api/roles').set('Cookie', cookie);
    expect(respuesta.status).toBe(403);
  });
});
