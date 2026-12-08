import { diaAFecha, diaDeNegocio, fechaADia } from '../utils/promociones.js';
import type { Prisma } from '@prisma/client';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAMPO_FOTO_TRABAJADOR, CARPETA_IMAGENES_TRABAJADORES } from '../config/multer.js';
import { prisma } from '../config/prisma.js';
import { ArchivoInvalidoError, NotFoundError, ValidationError } from '../errors/index.js';
import type {
  ActualizarTrabajadorInput,
  CrearTrabajadorInput,
  JornadaInput,
  VincularTrabajadorInput,
} from '../schemas/trabajadores.schema.js';
import type { UsuarioSesion } from '../types/auth.types.js';
import {
  generarNombreImagen,
  resolverRutaConfinada,
  tipoImagenPorContenido,
  tipoImagenPorExtension,
} from '../utils/archivos.js';
import { hashPassword } from '../utils/hash.js';
import { TRABAJADOR_AGENDABLE } from './agenda.service.js';
import type { ImagenRecibida } from './imagenes-catalogo.service.js';
import { mapearTrabajador, mapearTrabajadorPublico, mapearUsuario, type TrabajadorCompleto } from './mapeos.js';
import { obtenerRolAsignable, validarQuedaAdministrador, validarRolNoExcedeActor } from './usuarios.service.js';

const INCLUIR_TRABAJADOR = {
  usuario: { include: { rol: true } },
  horarios: true,
} satisfies Prisma.PerfilTrabajadorInclude;

async function obtenerEntidad(id: number): Promise<TrabajadorCompleto> {
  const perfil = await prisma.perfilTrabajador.findUnique({ where: { id }, include: INCLUIR_TRABAJADOR });
  if (!perfil) {
    throw new NotFoundError('El trabajador solicitado no existe');
  }
  return perfil;
}

// Mensajes por campo en lugar del error genérico de registro duplicado.
async function exigirDocumentoLibre(documento: string, excluirId?: number): Promise<void> {
  const otro = await prisma.perfilTrabajador.findUnique({ where: { documento }, select: { id: true } });
  if (otro && otro.id !== excluirId) {
    throw new ValidationError('Ya existe un trabajador con ese documento', [
      { campo: 'documento', mensaje: 'Este documento ya está registrado' },
    ]);
  }
}

async function exigirCorreoLibre(correo: string, excluirUsuarioId?: number): Promise<void> {
  const otro = await prisma.usuario.findUnique({ where: { correo }, select: { id: true } });
  if (otro && otro.id !== excluirUsuarioId) {
    throw new ValidationError('Ya existe una cuenta con ese correo', [
      { campo: 'correo', mensaje: 'Este correo ya está en uso' },
    ]);
  }
}

const filasHorario = (horarios: JornadaInput[]) =>
  horarios.map(({ diaSemana, horaInicio, horaFin, almuerzoInicio, almuerzoFin }) => ({
    diaSemana,
    horaInicio,
    horaFin,
    almuerzoInicio,
    almuerzoFin,
  }));

function datosPerfil(datos: Omit<ActualizarTrabajadorInput, 'nombreCompleto' | 'correo' | 'rolId'>) {
  return {
    documento: datos.documento,
    telefono: datos.telefono,
    nombrePublico: datos.nombrePublico,
    especialidad: datos.especialidad,
    descripcion: datos.descripcion,
    atiendeCitas: datos.atiendeCitas,
  };
}

async function borrarFoto(nombre: string | null): Promise<void> {
  const ruta = nombre ? resolverRutaConfinada(CARPETA_IMAGENES_TRABAJADORES, nombre) : null;
  if (ruta) {
    await rm(ruta, { force: true });
  }
}

export async function listarTrabajadores() {
  const perfiles = await prisma.perfilTrabajador.findMany({
    include: INCLUIR_TRABAJADOR,
    orderBy: [{ usuario: { activo: 'desc' } }, { nombrePublico: 'asc' }],
  });
  return perfiles.map(mapearTrabajador);
}

export async function obtenerTrabajador(id: number) {
  return mapearTrabajador(await obtenerEntidad(id));
}

// Usuarios que todavía no tienen perfil de trabajador (para vincularlos).
export async function listarUsuariosSinPerfil() {
  const usuarios = await prisma.usuario.findMany({
    where: { perfilTrabajador: null },
    include: { rol: true },
    orderBy: { nombreCompleto: 'asc' },
  });
  return usuarios.map(mapearUsuario);
}

// Crea la cuenta de acceso, el perfil y el horario en una sola transacción.
export async function crearTrabajador(datos: CrearTrabajadorInput, actor: UsuarioSesion) {
  const rol = await obtenerRolAsignable(datos.rolId);
  await validarRolNoExcedeActor(rol, actor, 'asignar');
  await exigirCorreoLibre(datos.correo);
  await exigirDocumentoLibre(datos.documento);

  const perfil = await prisma.perfilTrabajador.create({
    data: {
      ...datosPerfil(datos),
      usuario: {
        create: {
          nombreCompleto: datos.nombreCompleto,
          correo: datos.correo,
          passwordHash: await hashPassword(datos.password),
          rolId: datos.rolId,
        },
      },
      horarios: { create: filasHorario(datos.horarios) },
    },
    include: INCLUIR_TRABAJADOR,
  });
  return mapearTrabajador(perfil);
}

export async function vincularTrabajador(datos: VincularTrabajadorInput, actor: UsuarioSesion) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: datos.usuarioId },
    include: { rol: true, perfilTrabajador: { select: { id: true } } },
  });
  if (!usuario) {
    throw new ValidationError('El usuario seleccionado no existe', [{ campo: 'usuarioId', mensaje: 'Elige otro usuario' }]);
  }
  if (usuario.perfilTrabajador) {
    throw new ValidationError('Ese usuario ya es trabajador', [{ campo: 'usuarioId', mensaje: 'Elige otro usuario' }]);
  }
  await validarRolNoExcedeActor(usuario.rol, actor, 'gestionar');
  await exigirDocumentoLibre(datos.documento);

  const perfil = await prisma.perfilTrabajador.create({
    data: { ...datosPerfil(datos), usuarioId: usuario.id, horarios: { create: filasHorario(datos.horarios) } },
    include: INCLUIR_TRABAJADOR,
  });
  return mapearTrabajador(perfil);
}

export async function actualizarTrabajador(id: number, datos: ActualizarTrabajadorInput, actor: UsuarioSesion) {
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  const rolFinal = datos.rolId === actual.usuario.rolId ? actual.usuario.rol : await obtenerRolAsignable(datos.rolId);
  if (rolFinal.id !== actual.usuario.rolId) {
    await validarRolNoExcedeActor(rolFinal, actor, 'asignar');
  }
  await validarQuedaAdministrador(actual.usuario, { activo: actual.usuario.activo, esAdministrador: rolFinal.esSistema });
  await exigirCorreoLibre(datos.correo, actual.usuarioId);
  await exigirDocumentoLibre(datos.documento, id);

  const perfil = await prisma.perfilTrabajador.update({
    where: { id },
    data: {
      ...datosPerfil(datos),
      usuario: { update: { nombreCompleto: datos.nombreCompleto, correo: datos.correo, rolId: datos.rolId } },
    },
    include: INCLUIR_TRABAJADOR,
  });
  return mapearTrabajador(perfil);
}

// Reemplaza el horario semanal completo. Las citas ya agendadas no cambian.
export async function actualizarHorario(id: number, horarios: JornadaInput[], actor: UsuarioSesion) {
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  const perfil = await prisma.perfilTrabajador.update({
    where: { id },
    data: { horarios: { deleteMany: {}, create: filasHorario(horarios) } },
    include: INCLUIR_TRABAJADOR,
  });
  return mapearTrabajador(perfil);
}

// Activa o desactiva la cuenta: un trabajador inactivo no inicia sesión ni aparece en la agenda.
export async function cambiarEstado(id: number, activo: boolean, actor: UsuarioSesion) {
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  await validarQuedaAdministrador(actual.usuario, { activo, esAdministrador: actual.usuario.rol.esSistema });
  await prisma.usuario.update({ where: { id: actual.usuarioId }, data: { activo } });
  return obtenerTrabajador(id);
}

export async function restablecerPassword(id: number, password: string, actor: UsuarioSesion) {
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  await prisma.usuario.update({ where: { id: actual.usuarioId }, data: { passwordHash: await hashPassword(password) } });
  return obtenerTrabajador(id);
}

export async function guardarFoto(id: number, archivo: ImagenRecibida | undefined, actor: UsuarioSesion) {
  if (!archivo) {
    throw new ValidationError('Debes adjuntar la foto', [
      { campo: CAMPO_FOTO_TRABAJADOR, mensaje: 'Selecciona una imagen JPG, JPEG, PNG o WEBP' },
    ]);
  }
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  // El contenido real debe coincidir con la extensión declarada (multer ya filtró extensión, MIME y tamaño).
  const tipoDeclarado = tipoImagenPorExtension(archivo.originalname);
  const tipoReal = tipoImagenPorContenido(archivo.buffer);
  if (!tipoReal || tipoReal !== tipoDeclarado) {
    throw new ArchivoInvalidoError(
      'El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida o no coincide con su extensión',
    );
  }
  await mkdir(CARPETA_IMAGENES_TRABAJADORES, { recursive: true });
  const nombre = generarNombreImagen(`trabajador-${id}`, tipoReal);
  await writeFile(join(CARPETA_IMAGENES_TRABAJADORES, nombre), archivo.buffer, { flag: 'wx' });

  const perfil = await prisma.perfilTrabajador.update({
    where: { id },
    data: { fotoRuta: nombre },
    include: INCLUIR_TRABAJADOR,
  });
  await borrarFoto(actual.fotoRuta);
  return { reemplazada: actual.fotoRuta !== null, trabajador: mapearTrabajador(perfil) };
}

export async function eliminarFoto(id: number, actor: UsuarioSesion) {
  const actual = await obtenerEntidad(id);
  await validarRolNoExcedeActor(actual.usuario.rol, actor, 'gestionar');
  if (!actual.fotoRuta) {
    throw new NotFoundError('El trabajador no tiene foto');
  }
  const perfil = await prisma.perfilTrabajador.update({
    where: { id },
    data: { fotoRuta: null },
    include: INCLUIR_TRABAJADOR,
  });
  await borrarFoto(actual.fotoRuta);
  return mapearTrabajador(perfil);
}

// Página pública: solo quienes atienden citas y tienen al menos un día de trabajo.
const cerroHoy = (fecha: Date | null) => fecha !== null && fechaADia(fecha) === diaDeNegocio();

export async function listarTrabajadoresPublicos() {
  const perfiles = await prisma.perfilTrabajador.findMany({
    where: { ...TRABAJADOR_AGENDABLE, horarios: { some: {} } },
    select: {
      id: true,
      nombrePublico: true,
      especialidad: true,
      descripcion: true,
      fotoRuta: true,
      fechaCerrada: true,
      // Solo el día: las horas del horario no salen del panel.
      horarios: { select: { diaSemana: true }, orderBy: { diaSemana: 'asc' } },
    },
    orderBy: { nombrePublico: 'asc' },
  });
  return perfiles.map((perfil) => ({
    ...mapearTrabajadorPublico(perfil),
    diasAtencion: perfil.horarios.map((horario) => horario.diaSemana),
    cerradoHoy: cerroHoy(perfil.fechaCerrada),
  }));
}

// Panel de citas: para filtrar por trabajador, reconocer "mis citas" y reasignar.
export async function listarParaCitas() {
  const perfiles = await prisma.perfilTrabajador.findMany({
    select: { id: true, nombrePublico: true, fotoRuta: true, usuarioId: true, atiendeCitas: true, fechaCerrada: true, usuario: { select: { activo: true } } },
    orderBy: { nombrePublico: 'asc' },
  });
  return perfiles.map(({ usuario, atiendeCitas, fechaCerrada, ...perfil }) => ({
    ...mapearTrabajadorPublico({ ...perfil, especialidad: null, descripcion: null }),
    usuarioId: perfil.usuarioId,
    // Se le pueden asignar citas nuevas.
    asignable: atiendeCitas && usuario.activo,
    cerradoHoy: cerroHoy(fechaCerrada),
  }));
}

// Cerrar o iniciar el día propio: solo afecta las solicitudes nuevas para hoy; las ya recibidas no cambian.
export async function cambiarMiDia(usuarioId: number, cerrado: boolean) {
  const perfil = await prisma.perfilTrabajador.findUnique({ where: { usuarioId }, select: { id: true } });
  if (!perfil) {
    throw new NotFoundError('Tu usuario no tiene perfil de trabajador');
  }
  await prisma.perfilTrabajador.update({
    where: { id: perfil.id },
    data: { fechaCerrada: cerrado ? diaAFecha(diaDeNegocio()) : null },
  });
  return { cerradoHoy: cerrado };
}
