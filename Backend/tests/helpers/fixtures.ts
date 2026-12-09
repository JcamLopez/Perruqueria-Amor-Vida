import type { Express } from 'express';
import request from 'supertest';
import { prisma } from '../../src/config/prisma.js';
import { hashPassword } from '../../src/utils/hash.js';

export const PASSWORD_PRUEBA = 'Clave-Segura-123';
export const NOMBRE_COOKIE = 'sesion_amor_vida';

const CLAVES_BASE = ['roles.gestionar', 'usuarios.gestionar', 'catalogo.ver'] as const;

// Vacía las tablas en orden seguro para llaves foráneas. Solo se ejecuta contra la BD de pruebas.
export async function limpiarBaseDeDatos(): Promise<void> {
  await prisma.redencionFidelizacion.deleteMany();
  await prisma.citaServicio.deleteMany();
  await prisma.cita.deleteMany();
  await prisma.horarioTrabajador.deleteMany();
  await prisma.perfilTrabajador.deleteMany();
  await prisma.ordenDetalle.deleteMany();
  await prisma.ordenServicio.deleteMany();
  await prisma.ventaDetalle.deleteMany();
  await prisma.venta.deleteMany();
  await prisma.campanaFidelizacion.deleteMany();
  await prisma.mascota.deleteMany();
  await prisma.propietario.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.categoriaProducto.deleteMany();
  await prisma.paqueteServicio.deleteMany();
  await prisma.paquete.deleteMany();
  await prisma.servicio.deleteMany();
  await prisma.promocion.deleteMany();
  await prisma.configuracionNegocio.deleteMany();
  await prisma.publicacionGaleria.deleteMany();
  await prisma.publicacionGanador.deleteMany();
  await prisma.animalAdopcion.deleteMany();
  await prisma.noticia.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.rolPermiso.deleteMany();
  await prisma.rol.deleteMany();
  await prisma.permiso.deleteMany();
}

// Crea el catálogo mínimo de permisos de prueba y devuelve sus identificadores por clave.
export async function crearCatalogoBase(): Promise<Record<string, number>> {
  const ids: Record<string, number> = {};
  for (const clave of CLAVES_BASE) {
    const permiso = await prisma.permiso.create({
      data: { clave, modulo: 'Pruebas', descripcion: `Permiso de prueba: ${clave}` },
    });
    ids[clave] = permiso.id;
  }
  return ids;
}

interface DatosRol {
  nombre: string;
  esSistema?: boolean;
  activo?: boolean;
  permisoIds?: number[];
}

export async function crearRol(datos: DatosRol) {
  return prisma.rol.create({
    data: {
      nombre: datos.nombre,
      esSistema: datos.esSistema ?? false,
      activo: datos.activo ?? true,
      permisos: {
        create: (datos.permisoIds ?? []).map((permisoId) => ({ permisoId })),
      },
    },
  });
}

interface DatosUsuario {
  rolId: number;
  correo: string;
  nombreCompleto?: string;
  activo?: boolean;
  password?: string;
}

export async function crearUsuario(datos: DatosUsuario) {
  return prisma.usuario.create({
    data: {
      nombreCompleto: datos.nombreCompleto ?? 'Usuario de Prueba',
      correo: datos.correo,
      passwordHash: await hashPassword(datos.password ?? PASSWORD_PRUEBA),
      rolId: datos.rolId,
      activo: datos.activo ?? true,
    },
  });
}

// Rol de sistema con todos los permisos de prueba y un usuario administrador activo.
export async function crearAdministrador(ids: Record<string, number>, correo = 'admin@prueba.test') {
  const rol = await crearRol({
    nombre: 'Administrador',
    esSistema: true,
    permisoIds: [ids['roles.gestionar'], ids['usuarios.gestionar'], ids['catalogo.ver']],
  });
  const usuario = await crearUsuario({ rolId: rol.id, correo, nombreCompleto: 'Administrador de Prueba' });
  return { rol, usuario };
}

// Inicia sesión por HTTP y devuelve la cookie de sesión lista para reenviarse ("nombre=valor").
export async function iniciarSesion(
  app: Express,
  correo: string,
  password: string = PASSWORD_PRUEBA,
): Promise<string> {
  const respuesta = await request(app).post('/api/auth/login').send({ correo, password });
  if (respuesta.status !== 200) {
    throw new Error(`No se pudo iniciar sesión de prueba (${respuesta.status})`);
  }
  const cookies: string[] = ([] as string[]).concat(respuesta.headers['set-cookie'] ?? []);
  const cookie = cookies.find((valor) => valor.startsWith(`${NOMBRE_COOKIE}=`));
  if (!cookie) {
    throw new Error('El login no devolvió la cookie de sesión');
  }
  return cookie.split(';')[0] ?? '';
}

// Crea (si no existen) los permisos indicados, un rol con ellos y un usuario; devuelve su cookie de sesión.
export async function crearSesionConPermisos(
  app: Express,
  claves: readonly string[],
  correo: string,
): Promise<string> {
  const permisoIds: number[] = [];
  for (const clave of claves) {
    const permiso = await prisma.permiso.upsert({
      where: { clave },
      update: {},
      create: { clave, modulo: 'Pruebas', descripcion: `Permiso de prueba: ${clave}` },
    });
    permisoIds.push(permiso.id);
  }
  const rol = await crearRol({ nombre: `Rol ${correo}`, permisoIds });
  await crearUsuario({ rolId: rol.id, correo });
  return iniciarSesion(app, correo);
}
