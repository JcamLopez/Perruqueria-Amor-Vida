import bcrypt from 'bcrypt';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import '../src/config/env.js';

const prisma = new PrismaClient();

const esquemaAdminSemilla = z.object({
  SEED_ADMIN_NOMBRE: z
    .string({ error: 'SEED_ADMIN_NOMBRE es obligatoria' })
    .min(1, 'SEED_ADMIN_NOMBRE no puede estar vacía')
    .max(120, 'SEED_ADMIN_NOMBRE no puede superar 120 caracteres'),
  SEED_ADMIN_CORREO: z
    .email({ error: 'SEED_ADMIN_CORREO debe ser un correo válido' })
    .max(120, 'SEED_ADMIN_CORREO no puede superar 120 caracteres'),
  SEED_ADMIN_PASSWORD: z
    .string({ error: 'SEED_ADMIN_PASSWORD es obligatoria' })
    .min(8, 'SEED_ADMIN_PASSWORD debe tener al menos 8 caracteres'),
});

const PERMISOS = [
  { clave: 'propietarios.gestionar', modulo: 'Propietarios', descripcion: 'Crear, editar y consultar propietarios y su historial' },
  { clave: 'mascotas.gestionar', modulo: 'Mascotas', descripcion: 'Gestionar mascotas y consentimientos informados' },
  { clave: 'ordenes.gestionar', modulo: 'Órdenes', descripcion: 'Registrar y actualizar órdenes de servicio' },
  { clave: 'citas.gestionar', modulo: 'Citas', descripcion: 'Ver y gestionar solicitudes de cita de la página pública' },
  { clave: 'servicios.gestionar', modulo: 'Servicios', descripcion: 'CRUD de servicios' },
  { clave: 'paquetes.gestionar', modulo: 'Paquetes', descripcion: 'CRUD de paquetes' },
  { clave: 'promociones.gestionar', modulo: 'Promociones', descripcion: 'CRUD de promociones' },
  { clave: 'catalogo.ver', modulo: 'Catálogo', descripcion: 'Consultar servicios, paquetes y promociones' },
  { clave: 'categorias.gestionar', modulo: 'Inventario', descripcion: 'CRUD de categorías de productos' },
  { clave: 'productos.ver', modulo: 'Inventario', descripcion: 'Consultar productos, precios y stock' },
  { clave: 'productos.gestionar', modulo: 'Inventario', descripcion: 'CRUD de productos' },
  { clave: 'ventas.registrar', modulo: 'Ventas', descripcion: 'Registrar cobros y ventas' },
  { clave: 'fidelizacion.gestionar', modulo: 'Fidelización', descripcion: 'CRUD de campañas de fidelización' },
  { clave: 'fidelizacion.redimir', modulo: 'Fidelización', descripcion: 'Marcar premios de fidelización como redimidos' },
  { clave: 'dashboard.ver', modulo: 'Dashboard', descripcion: 'Ver métricas económicas y de ventas' },
  { clave: 'usuarios.gestionar', modulo: 'Seguridad', descripcion: 'CRUD de usuarios del sistema' },
  { clave: 'roles.gestionar', modulo: 'Seguridad', descripcion: 'CRUD de roles y asignación de permisos' },
  { clave: 'configuracion.gestionar', modulo: 'Configuración', descripcion: 'Editar datos públicos del negocio' },
] as const;

const PERMISOS_RECEPCIONISTA = [
  'propietarios.gestionar',
  'mascotas.gestionar',
  'ordenes.gestionar',
  'citas.gestionar',
  'catalogo.ver',
  'productos.ver',
  'ventas.registrar',
  'fidelizacion.redimir',
] as const;

// Precios de ejemplo (COP): reemplazar desde el panel o editando este seed antes de producción.
const SERVICIOS_BASE = [
  { nombre: 'Baño', precio: '30000.00' },
  { nombre: 'Peluquería', precio: '45000.00' },
  { nombre: 'Corte de uñas', precio: '15000.00' },
  { nombre: 'Limpieza de oídos', precio: '15000.00' },
  { nombre: 'Tintura / Colorimetría', precio: '40000.00' },
] as const;

const CATEGORIAS_BASE = [
  'Desparasitantes',
  'Vitaminas',
  'Juguetes',
  'Shampoo',
  'Toallas',
  'Platos',
  'Collares',
] as const;

async function sembrarPermisos(): Promise<Map<string, number>> {
  const idsPorClave = new Map<string, number>();
  for (const permiso of PERMISOS) {
    const registro = await prisma.permiso.upsert({
      where: { clave: permiso.clave },
      update: { modulo: permiso.modulo, descripcion: permiso.descripcion },
      create: permiso,
    });
    idsPorClave.set(permiso.clave, registro.id);
  }
  return idsPorClave;
}

async function sembrarRoles(idsPorClave: Map<string, number>): Promise<void> {
  const administrador = await prisma.rol.upsert({
    where: { nombre: 'Administrador' },
    update: { esSistema: true },
    create: {
      nombre: 'Administrador',
      descripcion: 'Rol base protegido con control total del sistema',
      esSistema: true,
    },
  });

  const recepcionista = await prisma.rol.upsert({
    where: { nombre: 'Recepcionista / Peluquero' },
    update: {},
    create: {
      nombre: 'Recepcionista / Peluquero',
      descripcion: 'Atención a clientes, órdenes de servicio y ventas de productos',
      esSistema: false,
    },
  });

  const idsAdministrador = [...idsPorClave.values()].map((permisoId) => ({
    rolId: administrador.id,
    permisoId,
  }));
  await prisma.rolPermiso.createMany({ data: idsAdministrador, skipDuplicates: true });

  const idsRecepcionista = PERMISOS_RECEPCIONISTA.map((clave) => {
    const permisoId = idsPorClave.get(clave);
    if (permisoId === undefined) {
      throw new Error(`Permiso no encontrado en el catálogo: ${clave}`);
    }
    return { rolId: recepcionista.id, permisoId };
  });
  await prisma.rolPermiso.createMany({ data: idsRecepcionista, skipDuplicates: true });
}

async function sembrarAdministrador(): Promise<void> {
  const parseo = esquemaAdminSemilla.safeParse(process.env);
  if (!parseo.success) {
    const detalles = parseo.error.issues.map((issue) => `- ${issue.message}`).join('\n');
    throw new Error(`Variables del administrador inicial inválidas:\n${detalles}`);
  }
  const { SEED_ADMIN_NOMBRE, SEED_ADMIN_CORREO, SEED_ADMIN_PASSWORD } = parseo.data;

  const rolAdministrador = await prisma.rol.findUniqueOrThrow({
    where: { nombre: 'Administrador' },
  });

  // Solo crea el administrador si no existe: nunca sobrescribe su contraseña en ejecuciones posteriores.
  const existente = await prisma.usuario.findUnique({ where: { correo: SEED_ADMIN_CORREO } });
  if (existente) {
    return;
  }

  await prisma.usuario.create({
    data: {
      nombreCompleto: SEED_ADMIN_NOMBRE,
      correo: SEED_ADMIN_CORREO,
      passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 12),
      rolId: rolAdministrador.id,
      activo: true,
    },
  });
}

async function sembrarServicios(): Promise<void> {
  for (const servicio of SERVICIOS_BASE) {
    const existente = await prisma.servicio.findFirst({ where: { nombre: servicio.nombre } });
    if (!existente) {
      await prisma.servicio.create({ data: { nombre: servicio.nombre, precio: servicio.precio } });
    }
  }
}

async function sembrarCategorias(): Promise<void> {
  for (const nombre of CATEGORIAS_BASE) {
    await prisma.categoriaProducto.upsert({
      where: { nombre },
      update: {},
      create: { nombre },
    });
  }
}

async function sembrarConfiguracionNegocio(): Promise<void> {
  // Registro único: solo se crea si la tabla está vacía.
  const existente = await prisma.configuracionNegocio.findFirst();
  if (!existente) {
    await prisma.configuracionNegocio.create({
      data: { nombreComercial: 'Perruquería Amor y Vida' },
    });
  }
}

async function main(): Promise<void> {
  const idsPorClave = await sembrarPermisos();
  await sembrarRoles(idsPorClave);
  await sembrarAdministrador();
  await sembrarServicios();
  await sembrarCategorias();
  await sembrarConfiguracionNegocio();
  console.log('Seed ejecutado correctamente.');
}

main()
  .catch((error: unknown) => {
    console.error('Error al ejecutar el seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
