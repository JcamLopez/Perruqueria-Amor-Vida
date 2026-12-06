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
  PASSWORD_PRUEBA,
} from './helpers/fixtures.js';

beforeEach(async () => {
  await limpiarBaseDeDatos();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function prepararAdmin() {
  const ids = await crearCatalogoBase();
  const { rol, usuario } = await crearAdministrador(ids);
  const cookie = await iniciarSesion(app, 'admin@prueba.test');
  const rolRecepcion = await crearRol({ nombre: 'Recepcionista', permisoIds: [ids['catalogo.ver']] });
  return { ids, rolSistema: rol, adminId: usuario.id, cookie, rolRecepcion };
}

describe('CRUD de usuarios', () => {
  it('crea un usuario con contraseña hasheada y sin exponer el hash', async () => {
    const { rolRecepcion, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookie)
      .send({
        nombreCompleto: 'María López',
        correo: 'Maria@Prueba.test',
        password: 'Contrasena-Nueva-1',
        rolId: rolRecepcion.id,
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.correo).toBe('maria@prueba.test');
    expect(JSON.stringify(respuesta.body)).not.toMatch(/passwordHash|\$2[aby]\$/);

    const guardado = await prisma.usuario.findUniqueOrThrow({ where: { correo: 'maria@prueba.test' } });
    expect(guardado.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(guardado.passwordHash).not.toBe('Contrasena-Nueva-1');
  });

  it('responde 409 si el correo ya existe', async () => {
    const { rolRecepcion, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookie)
      .send({
        nombreCompleto: 'Duplicado',
        correo: 'admin@prueba.test',
        password: 'Contrasena-Nueva-1',
        rolId: rolRecepcion.id,
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGISTRO_DUPLICADO');
  });

  it('no permite asignar un rol desactivado (400)', async () => {
    const { cookie } = await prepararAdmin();
    const rolApagado = await crearRol({ nombre: 'Apagado', activo: false });

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookie)
      .send({
        nombreCompleto: 'Nuevo Usuario',
        correo: 'nuevo@prueba.test',
        password: 'Contrasena-Nueva-1',
        rolId: rolApagado.id,
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.detalles[0].mensaje).toMatch(/desactivado/);
  });

  it('lista usuarios sin exponer passwordHash', async () => {
    const { cookie } = await prepararAdmin();

    const respuesta = await request(app).get('/api/usuarios').set('Cookie', cookie);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(respuesta.body)).not.toMatch(/passwordHash/);
  });

  it('responde 403 a un usuario sin permiso usuarios.gestionar', async () => {
    const { rolRecepcion } = await prepararAdmin();
    await crearUsuario({ rolId: rolRecepcion.id, correo: 'recepcion@prueba.test' });
    const cookieRecepcion = await iniciarSesion(app, 'recepcion@prueba.test');

    const respuesta = await request(app).get('/api/usuarios').set('Cookie', cookieRecepcion);
    expect(respuesta.status).toBe(403);
  });
});

describe('Protección del último administrador activo', () => {
  it('impide desactivar al único administrador activo (409)', async () => {
    const { adminId, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .patch(`/api/usuarios/${adminId}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    const admin = await prisma.usuario.findUniqueOrThrow({ where: { id: adminId } });
    expect(admin.activo).toBe(true);
  });

  it('impide cambiar de rol al único administrador activo (409)', async () => {
    const { adminId, cookie, rolRecepcion } = await prepararAdmin();

    const respuesta = await request(app)
      .patch(`/api/usuarios/${adminId}`)
      .set('Cookie', cookie)
      .send({ rolId: rolRecepcion.id });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
  });

  it('permite desactivar a un administrador cuando queda otro activo', async () => {
    const { adminId, cookie } = await prepararAdmin();
    const rolSistema = await prisma.rol.findUniqueOrThrow({ where: { nombre: 'Administrador' } });
    const segundoAdmin = await crearUsuario({ rolId: rolSistema.id, correo: 'admin2@prueba.test' });

    const respuesta = await request(app)
      .patch(`/api/usuarios/${segundoAdmin.id}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.activo).toBe(false);

    const ultimo = await request(app)
      .patch(`/api/usuarios/${adminId}/estado`)
      .set('Cookie', cookie)
      .send({ activo: false });
    expect(ultimo.status).toBe(409);
  });
});

describe('Restablecer contraseña', () => {
  it('cambia la contraseña y la anterior deja de funcionar', async () => {
    const { rolRecepcion, cookie } = await prepararAdmin();
    const usuario = await crearUsuario({ rolId: rolRecepcion.id, correo: 'cambio@prueba.test' });

    const respuesta = await request(app)
      .post(`/api/usuarios/${usuario.id}/restablecer-password`)
      .set('Cookie', cookie)
      .send({ password: 'Nueva-Clave-456' });

    expect(respuesta.status).toBe(200);
    expect(JSON.stringify(respuesta.body)).not.toMatch(/passwordHash/);

    const conNueva = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'cambio@prueba.test', password: 'Nueva-Clave-456' });
    expect(conNueva.status).toBe(200);

    const conAnterior = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'cambio@prueba.test', password: PASSWORD_PRUEBA });
    expect(conAnterior.status).toBe(401);
  });
});

// Gestor sin rol de sistema: puede gestionar usuarios, pero no tiene roles.gestionar.
async function prepararGestor() {
  const base = await prepararAdmin();
  const rolGestor = await crearRol({
    nombre: 'Gestor de personal',
    permisoIds: [base.ids['usuarios.gestionar'], base.ids['catalogo.ver']],
  });
  await crearUsuario({ rolId: rolGestor.id, correo: 'gestor@prueba.test' });
  const cookieGestor = await iniciarSesion(app, 'gestor@prueba.test');
  const rolSuperior = await crearRol({
    nombre: 'Supervisor',
    permisoIds: [base.ids['roles.gestionar'], base.ids['catalogo.ver']],
  });
  return { ...base, rolGestor, rolSuperior, cookieGestor };
}

describe('Escalada de privilegios al gestionar usuarios', () => {
  it('impide a un gestor sin rol de sistema crear un usuario con el rol de sistema (403)', async () => {
    const { rolSistema, cookieGestor } = await prepararGestor();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookieGestor)
      .send({
        nombreCompleto: 'Intruso Admin',
        correo: 'intruso@prueba.test',
        password: 'Clave-Intruso-1',
        rolId: rolSistema.id,
      });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.codigo).toBe('SIN_PERMISO');
    expect(await prisma.usuario.findUnique({ where: { correo: 'intruso@prueba.test' } })).toBeNull();
  });

  it('impide crear un usuario con un rol que tiene permisos que el gestor no posee (403)', async () => {
    const { rolSuperior, cookieGestor } = await prepararGestor();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookieGestor)
      .send({
        nombreCompleto: 'Supervisor Falso',
        correo: 'supervisor@prueba.test',
        password: 'Clave-Supervisor-1',
        rolId: rolSuperior.id,
      });

    expect(respuesta.status).toBe(403);
    expect(respuesta.body.codigo).toBe('SIN_PERMISO');
    expect(await prisma.usuario.findUnique({ where: { correo: 'supervisor@prueba.test' } })).toBeNull();
  });

  it('impide editar un usuario para asignarle un rol superior al del gestor (403)', async () => {
    const { rolRecepcion, rolSuperior, cookieGestor } = await prepararGestor();
    const usuario = await crearUsuario({ rolId: rolRecepcion.id, correo: 'ascenso@prueba.test' });

    const respuesta = await request(app)
      .patch(`/api/usuarios/${usuario.id}`)
      .set('Cookie', cookieGestor)
      .send({ rolId: rolSuperior.id });

    expect(respuesta.status).toBe(403);
    const guardado = await prisma.usuario.findUniqueOrThrow({ where: { id: usuario.id } });
    expect(guardado.rolId).toBe(rolRecepcion.id);
  });

  it('impide al gestor restablecer la contraseña o desactivar a un administrador del sistema (403)', async () => {
    const { adminId, cookieGestor } = await prepararGestor();

    const restablecer = await request(app)
      .post(`/api/usuarios/${adminId}/restablecer-password`)
      .set('Cookie', cookieGestor)
      .send({ password: 'Toma-De-Control-1' });
    expect(restablecer.status).toBe(403);

    const desactivar = await request(app)
      .patch(`/api/usuarios/${adminId}/estado`)
      .set('Cookie', cookieGestor)
      .send({ activo: false });
    expect(desactivar.status).toBe(403);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'admin@prueba.test', password: PASSWORD_PRUEBA });
    expect(login.status).toBe(200);
  });

  it('permite al gestor asignar un rol cuyos permisos ya posee (201)', async () => {
    const { rolRecepcion, cookieGestor } = await prepararGestor();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookieGestor)
      .send({
        nombreCompleto: 'Nueva Recepción',
        correo: 'nueva@prueba.test',
        password: 'Clave-Recepcion-1',
        rolId: rolRecepcion.id,
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.rol.id).toBe(rolRecepcion.id);
  });

  it('permite a un administrador del sistema crear otro administrador (201)', async () => {
    const { rolSistema, cookie } = await prepararAdmin();

    const respuesta = await request(app)
      .post('/api/usuarios')
      .set('Cookie', cookie)
      .send({
        nombreCompleto: 'Segunda Administradora',
        correo: 'admin2@prueba.test',
        password: 'Clave-Admin-2',
        rolId: rolSistema.id,
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.rol.esSistema).toBe(true);
  });
});
