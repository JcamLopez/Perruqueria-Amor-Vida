import { ImagenNoticia, Noticia,
  Prisma,
  type CampanaFidelizacion,
  type CategoriaProducto,
  type ConfiguracionNegocio,
  type Especie,
  type OrdenServicio,
  type Producto,
  type Promocion,
  type PublicacionGaleria,
  type PublicacionGanador,
  type TemperamentoMascota,
  type TipoDescuento,
  type TipoItemOrden,
  type TipoItemVenta,
  type Venta,
} from '@prisma/client';
import {
  URL_IMAGENES_CATALOGO,
  URL_IMAGENES_GALERIA,
  URL_IMAGENES_ADOPCION, URL_IMAGENES_NOTICIAS, URL_IMAGENES_GANADORES,
  URL_IMAGENES_TRABAJADORES,
} from '../config/multer.js';
import { esUrlAbsoluta } from './almacenamiento.service.js';
import { analizarEnlaceVideo } from '../utils/enlaces.js';
import { tipoPorExtension } from '../utils/archivos.js';
import { calcularEdad, formatearFechaCalendario } from '../utils/edad.js';
import { calcularAlertas } from '../utils/inventario.js';
import { calcularLinea, calcularTotales, esEditable, leerIncluidos, transicionesDesde, type LineaMonetaria } from '../utils/ordenes.js';
import { estadoCampana, type ProgresoCalculado } from '../utils/fidelizacion.js';
import { estadoVigencia, estaVigente, diaDeNegocio, fechaADia } from '../utils/promociones.js';

// Transforman entidades de Prisma a la forma pública de la API.
// Nunca incluyen passwordHash ni rutas internas de archivos.

// La BD guarda el nombre del archivo local o la URL completa del almacén en la nube.
const urlConPrefijo = (prefijo: string, referencia: string) =>
  esUrlAbsoluta(referencia) ? referencia : `${prefijo}/${referencia}`;
export const urlPublica = (prefijo: string, referencia: string | null) =>
  referencia ? urlConPrefijo(prefijo, referencia) : null;

export interface UsuarioConRol {
  id: number;
  nombreCompleto: string;
  correo: string;
  activo: boolean;
  creadoEn: Date;
  rol: { id: number; nombre: string; esSistema: boolean; activo: boolean };
}

export interface PermisoPlano {
  id: number;
  clave: string;
  modulo: string;
  descripcion: string;
}

export interface RolConPermisos {
  id: number;
  nombre: string;
  descripcion: string | null;
  esSistema: boolean;
  activo: boolean;
  permisos: Array<{ permiso: PermisoPlano }>;
}

export function mapearUsuario(usuario: UsuarioConRol) {
  return {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    activo: usuario.activo,
    creadoEn: usuario.creadoEn,
    rol: {
      id: usuario.rol.id,
      nombre: usuario.rol.nombre,
      esSistema: usuario.rol.esSistema,
      activo: usuario.rol.activo,
    },
  };
}

export function mapearRol(rol: RolConPermisos) {
  return {
    id: rol.id,
    nombre: rol.nombre,
    descripcion: rol.descripcion,
    esSistema: rol.esSistema,
    activo: rol.activo,
    permisos: rol.permisos.map((relacion) => relacion.permiso),
  };
}

// ---------------------------------------------------------------------------
// Propietarios y mascotas
// ---------------------------------------------------------------------------

export interface PropietarioPlano {
  id: number;
  documento: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  creadoEn: Date;
  actualizadoEn: Date;
}

export interface MascotaPlana {
  id: number;
  propietarioId: number;
  nombre: string;
  especie: Especie;
  raza: string | null;
  fechaNacimiento: Date | null;
  edadManual: string | null;
  temperamento: TemperamentoMascota;
  esBravo: boolean;
  descripcion: string | null;
  consentimientoRuta: string | null;
  consentimientoFecha: Date | null;
  fotoRuta: string | null;
  fotoActualizadaEn: Date | null;
  activo: boolean;
  creadoEn: Date;
  actualizadoEn: Date;
}

export interface PropietarioResumen {
  id: number;
  documento: string;
  nombreCompleto: string;
  telefono: string;
  activo: boolean;
}

export function mapearPropietario(propietario: PropietarioPlano) {
  return {
    id: propietario.id,
    documento: propietario.documento,
    nombreCompleto: propietario.nombreCompleto,
    telefono: propietario.telefono,
    correo: propietario.correo,
    direccion: propietario.direccion,
    activo: propietario.activo,
    creadoEn: propietario.creadoEn,
    actualizadoEn: propietario.actualizadoEn,
  };
}

// Estado público del consentimiento: nunca expone la ruta interna del archivo.
export function mapearEstadoConsentimiento(mascota: Pick<MascotaPlana, 'consentimientoRuta' | 'consentimientoFecha'>) {
  const ruta = mascota.consentimientoRuta;
  return {
    tieneConsentimiento: ruta !== null,
    fechaCarga: ruta !== null ? mascota.consentimientoFecha : null,
    tipo: ruta !== null ? tipoPorExtension(ruta) : null,
  };
}

// Ruta autenticada de una foto privada. "v" cambia con cada carga para no mostrar una foto vieja en caché.
function urlFotoPrivada(base: string, ruta: string | null, actualizadaEn: Date | null): string | null {
  return ruta === null ? null : `${base}?v=${actualizadaEn?.getTime() ?? 0}`;
}

export function urlFotoMascota(mascota: Pick<MascotaPlana, 'id' | 'fotoRuta' | 'fotoActualizadaEn'>) {
  return urlFotoPrivada(`/api/mascotas/${mascota.id}/foto`, mascota.fotoRuta, mascota.fotoActualizadaEn);
}

export function urlFotoVisita(orden: Pick<OrdenServicio, 'id' | 'fotoRuta' | 'fotoActualizadaEn'>) {
  return urlFotoPrivada(`/api/ordenes/${orden.id}/foto`, orden.fotoRuta, orden.fotoActualizadaEn);
}

// Ficha de mascota sin datos del propietario (para el detalle del propietario).
export function mapearMascotaResumen(mascota: MascotaPlana) {
  return {
    id: mascota.id,
    propietarioId: mascota.propietarioId,
    nombre: mascota.nombre,
    especie: mascota.especie,
    raza: mascota.raza,
    fechaNacimiento: mascota.fechaNacimiento ? formatearFechaCalendario(mascota.fechaNacimiento) : null,
    edadManual: mascota.edadManual,
    edad: mascota.fechaNacimiento ? calcularEdad(mascota.fechaNacimiento) : null,
    temperamento: mascota.temperamento,
    esBravo: mascota.esBravo,
    descripcion: mascota.descripcion,
    activo: mascota.activo,
    consentimiento: mapearEstadoConsentimiento(mascota),
    fotoUrl: urlFotoMascota(mascota),
    creadoEn: mascota.creadoEn,
    actualizadoEn: mascota.actualizadoEn,
  };
}

export function mapearMascota(mascota: MascotaPlana & { propietario: PropietarioResumen }) {
  return {
    ...mapearMascotaResumen(mascota),
    propietario: {
      id: mascota.propietario.id,
      documento: mascota.propietario.documento,
      nombreCompleto: mascota.propietario.nombreCompleto,
      telefono: mascota.propietario.telefono,
      activo: mascota.propietario.activo,
    },
  };
}

// ---------------------------------------------------------------------------
// Catálogo de servicios
// ---------------------------------------------------------------------------

interface ItemCatalogoPlano {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: Prisma.Decimal;
  imagenUrl: string | null;
  visiblePublico: boolean;
  activo: boolean;
}

export interface ServicioPlano extends ItemCatalogoPlano {
  duracionMinutos: number;
}

function mapearItemCatalogo(item: ItemCatalogoPlano) {
  return {
    id: item.id,
    nombre: item.nombre,
    descripcion: item.descripcion,
    precio: item.precio.toNumber(),
    imagenUrl: urlImagen(item.imagenUrl),
    visiblePublico: item.visiblePublico,
    activo: item.activo,
  };
}

// Duración efectiva de un paquete: la propia o, si no tiene, la suma de sus servicios.
export function duracionPaquete(paquete: {
  duracionMinutos: number | null;
  servicios: Array<{ servicio: { duracionMinutos: number } }>;
}): number {
  return paquete.duracionMinutos ?? paquete.servicios.reduce((suma, { servicio }) => suma + servicio.duracionMinutos, 0);
}

// imagenUrl guarda solo el nombre del archivo; la API devuelve su URL pública.
export function mapearServicio(servicio: ServicioPlano) {
  return { ...mapearItemCatalogo(servicio), duracionMinutos: servicio.duracionMinutos };
}

// ---------------------------------------------------------------------------
// Paquetes
// ---------------------------------------------------------------------------

export interface PaquetePlano extends ItemCatalogoPlano {
  duracionMinutos: number | null;
  servicios: Array<{ servicio: ServicioPlano }>;
}

// Compara el precio especial con la suma de los precios actuales de los servicios incluidos.
// Un ahorro negativo significa que el paquete cuesta más que comprar los servicios por separado.
function calcularComparativo(precioPaquete: Prisma.Decimal, preciosIndividuales: Prisma.Decimal[]) {
  const suma = preciosIndividuales.reduce(
    (acumulado, precio) => acumulado.plus(precio),
    new Prisma.Decimal(0),
  );
  const ahorro = suma.minus(precioPaquete);
  return {
    sumaIndividual: suma.toNumber(),
    ahorro: ahorro.toNumber(),
    porcentajeAhorro: suma.isZero() ? 0 : ahorro.dividedBy(suma).times(100).toDecimalPlaces(1).toNumber(),
  };
}

export function mapearPaquete(paquete: PaquetePlano) {
  const incluidos = paquete.servicios.map((relacion) => relacion.servicio);
  return {
    ...mapearItemCatalogo(paquete),
    // null = se usa la suma de los servicios (duracionTotal).
    duracionMinutos: paquete.duracionMinutos,
    duracionTotal: duracionPaquete(paquete),
    servicios: incluidos.map(mapearServicio),
    tieneServiciosInactivos: incluidos.some((servicio) => !servicio.activo),
    comparativo: calcularComparativo(
      paquete.precio,
      incluidos.map((servicio) => servicio.precio),
    ),
  };
}

// ---------------------------------------------------------------------------
// Promociones
// ---------------------------------------------------------------------------

// Servicio, paquete o producto al que apunta una promoción.
export interface ItemPromocion {
  id: number;
  nombre: string;
  precio: Prisma.Decimal;
  activo: boolean;
}

export function mapearPromocion(promocion: Promocion, item: ItemPromocion | null) {
  const itemInactivo = promocion.aplicaA !== 'GENERAL' && !item?.activo;
  return {
    id: promocion.id,
    nombre: promocion.nombre,
    descripcion: promocion.descripcion,
    tipoDescuento: promocion.tipoDescuento,
    valor: promocion.tipoDescuento === 'DOS_POR_UNO' ? null : promocion.valor.toNumber(),
    aplicaA: promocion.aplicaA,
    referenciaId: promocion.referenciaId,
    item: item ? { id: item.id, nombre: item.nombre, precio: item.precio.toNumber(), activo: item.activo } : null,
    itemInactivo,
    fechaInicio: promocion.fechaInicio ? fechaADia(promocion.fechaInicio) : null,
    fechaFin: promocion.fechaFin ? fechaADia(promocion.fechaFin) : null,
    estadoVigencia: estadoVigencia(promocion),
    // true solo si hoy se puede cobrar: activa, dentro de fechas y con su ítem disponible.
    vigente: estaVigente(promocion) && !itemInactivo,
    visiblePublico: promocion.visiblePublico,
    activo: promocion.activo,
  };
}

// ---------------------------------------------------------------------------
// Órdenes de servicio
// ---------------------------------------------------------------------------

export type LineaOrden = LineaMonetaria & {
  tipoItem: TipoItemOrden;
  referenciaId: number;
  descripcion: string;
  promocionId: number | null;
  promocionDescripcion: string | null;
  incluye: string | null;
};

export function mapearLineaOrden(linea: LineaOrden) {
  const montos = calcularLinea(linea);
  return {
    tipo: linea.tipoItem,
    referenciaId: linea.referenciaId,
    descripcion: linea.descripcion,
    // Servicios que trae la línea de un paquete.
    incluye: leerIncluidos(linea.incluye),
    cantidad: linea.cantidad,
    precioUnitario: linea.precioAplicado.toNumber(),
    subtotal: montos.subtotal.toNumber(),
    descuento: montos.descuento.toNumber(),
    total: montos.total.toNumber(),
    promocionId: linea.promocionId,
    promocionDescripcion: linea.promocionDescripcion,
  };
}

export function mapearTotales(lineas: readonly LineaMonetaria[]) {
  const totales = calcularTotales(lineas);
  return {
    subtotal: totales.subtotal.toNumber(),
    descuentoTotal: totales.descuento.toNumber(),
    total: totales.total.toNumber(),
  };
}

export function mapearMascotaOrden(mascota: MascotaPlana & { propietario: PropietarioResumen }) {
  return {
    id: mascota.id,
    nombre: mascota.nombre,
    especie: mascota.especie,
    raza: mascota.raza,
    esBravo: mascota.esBravo,
    // Notas de manejo de la ficha.
    descripcion: mascota.descripcion,
    activo: mascota.activo,
    tieneConsentimiento: mascota.consentimientoRuta !== null,
    fotoUrl: urlFotoMascota(mascota),
    propietario: {
      id: mascota.propietario.id,
      nombreCompleto: mascota.propietario.nombreCompleto,
      documento: mascota.propietario.documento,
      telefono: mascota.propietario.telefono,
    },
  };
}

export function mapearOrden(
  orden: OrdenServicio & {
    detalles: Array<LineaOrden & { id: number }>;
    usuario: { id: number; nombreCompleto: string };
    mascota: MascotaPlana & { propietario: PropietarioResumen };
  },
) {
  const { propietario, ...mascota } = mapearMascotaOrden(orden.mascota);
  return {
    id: orden.id,
    fechaAtencion: orden.fechaAtencion,
    estado: orden.estado,
    editable: esEditable(orden.estado) && orden.ventaId === null,
    transiciones: transicionesDesde(orden.estado),
    observaciones: orden.observaciones,
    // Foto opcional de la visita (privada).
    fotoUrl: urlFotoVisita(orden),
    // Se puede cargar foto en cualquier estado salvo cancelada.
    admiteFoto: orden.estado !== 'CANCELADO',
    registradaPor: orden.usuario,
    cobrada: orden.ventaId !== null,
    // Recibo en el que se cobró.
    ventaId: orden.ventaId,
    mascota,
    propietario,
    faltaConsentimiento: !mascota.tieneConsentimiento,
    items: orden.detalles.map((detalle) => ({ id: detalle.id, ...mapearLineaOrden(detalle) })),
    ...mapearTotales(orden.detalles),
  };
}

// ---------------------------------------------------------------------------
// Inventario
// ---------------------------------------------------------------------------

export function mapearCategoria(categoria: CategoriaProducto & { _count?: { productos: number } }) {
  return {
    id: categoria.id,
    nombre: categoria.nombre,
    descripcion: categoria.descripcion,
    activo: categoria.activo,
    // Solo viaja cuando se pide el conteo.
    totalProductos: categoria._count?.productos,
  };
}

export function mapearProducto(producto: Producto & { categoria: CategoriaProducto }) {
  return {
    id: producto.id,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    categoriaId: producto.categoriaId,
    categoria: { id: producto.categoria.id, nombre: producto.categoria.nombre, activo: producto.categoria.activo },
    precioVenta: producto.precioVenta.toNumber(),
    stockActual: producto.stockActual,
    stockMinimo: producto.stockMinimo,
    fechaVencimiento: producto.fechaVencimiento ? fechaADia(producto.fechaVencimiento) : null,
    imagenUrl: urlImagen(producto.imagenUrl),
    visiblePublico: producto.visiblePublico,
    activo: producto.activo,
    alertas: calcularAlertas(producto),
  };
}

// Producto que aparece en las alertas del dashboard.
export function mapearProductoAlerta(producto: Producto & { categoria: CategoriaProducto }) {
  return {
    id: producto.id,
    nombre: producto.nombre,
    categoria: producto.categoria.nombre,
    stockActual: producto.stockActual,
    stockMinimo: producto.stockMinimo,
    fechaVencimiento: producto.fechaVencimiento ? fechaADia(producto.fechaVencimiento) : null,
  };
}

// Productos que ofrece la caja, con las promociones que hoy se les pueden aplicar.
export function mapearProductoVendible(
  producto: Producto & { categoria: CategoriaProducto },
  promociones: readonly Promocion[],
) {
  const { id, nombre, categoria, precioVenta, stockActual, fechaVencimiento, imagenUrl, alertas } =
    mapearProducto(producto);
  return {
    id,
    nombre,
    categoria: categoria.nombre,
    precioVenta,
    stockActual,
    fechaVencimiento,
    imagenUrl,
    alertas,
    promociones: promociones.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      tipoDescuento: p.tipoDescuento,
      valor: p.tipoDescuento === 'DOS_POR_UNO' ? null : p.valor.toNumber(),
    })),
  };
}

// ---------------------------------------------------------------------------
// Ventas
// ---------------------------------------------------------------------------

export interface LineaVenta {
  tipoItem: TipoItemVenta;
  referenciaId: number;
  descripcionHistorica: string;
  cantidad: number;
  precioUnitario: Prisma.Decimal;
  descuentoAplicado: Prisma.Decimal;
  // Valor neto de la línea.
  subtotal: Prisma.Decimal;
  promocionId: number | null;
  promocionDescripcion: string | null;
  incluye: string | null;
  mascota: { id: number; nombre: string } | null;
}

export function mapearLineaVenta(linea: LineaVenta) {
  return {
    tipo: linea.tipoItem,
    referenciaId: linea.referenciaId,
    descripcion: linea.descripcionHistorica,
    incluye: leerIncluidos(linea.incluye),
    mascota: linea.mascota,
    cantidad: linea.cantidad,
    precioUnitario: linea.precioUnitario.toNumber(),
    subtotal: linea.precioUnitario.times(linea.cantidad).toNumber(),
    descuento: linea.descuentoAplicado.toNumber(),
    total: linea.subtotal.toNumber(),
    promocionId: linea.promocionId,
    promocionDescripcion: linea.promocionDescripcion,
  };
}

export function mapearVenta(
  venta: Venta & {
    detalles: Array<LineaVenta & { id: number }>;
    propietario: PropietarioResumen | null;
    usuario: { id: number; nombreCompleto: string };
    ordenes: Array<{ id: number }>;
  },
) {
  return {
    id: venta.id,
    fechaVenta: venta.fechaVenta,
    metodoPago: venta.metodoPago,
    notas: venta.notas,
    // null = "Cliente mostrador".
    propietario: venta.propietario,
    registradaPor: venta.usuario,
    ordenIds: venta.ordenes.map((orden) => orden.id),
    items: venta.detalles.map((detalle) => ({ id: detalle.id, ...mapearLineaVenta(detalle) })),
    subtotal: venta.subtotal.toNumber(),
    descuentoTotal: venta.descuentoTotal.toNumber(),
    total: venta.total.toNumber(),
  };
}

// ---------------------------------------------------------------------------
// Fidelización
// ---------------------------------------------------------------------------

export function mapearCampana(campana: CampanaFidelizacion & { _count?: { redenciones: number } }) {
  return {
    id: campana.id,
    titulo: campana.titulo,
    descripcion: campana.descripcion,
    tipoMeta: campana.tipoMeta,
    valorMeta: campana.valorMeta.toNumber(),
    periodicidad: campana.periodicidad,
    fechaInicio: campana.fechaInicio ? fechaADia(campana.fechaInicio) : null,
    fechaFin: campana.fechaFin ? fechaADia(campana.fechaFin) : null,
    alcance: campana.alcance,
    recompensa: campana.recompensaDescripcion,
    visiblePublico: campana.visiblePublico,
    activo: campana.activo,
    estado: estadoCampana(campana),
    creadoEn: campana.creadoEn,
    totalRedenciones: campana._count?.redenciones ?? 0,
  };
}

export function mapearProgreso(
  campana: CampanaFidelizacion,
  progreso: ProgresoCalculado,
  ventana: { desde: Date; hasta: Date },
) {
  return {
    campana: {
      id: campana.id,
      titulo: campana.titulo,
      descripcion: campana.descripcion,
      tipoMeta: campana.tipoMeta,
      periodicidad: campana.periodicidad,
      alcance: campana.alcance,
      recompensa: campana.recompensaDescripcion,
      visiblePublico: campana.visiblePublico,
    },
    ...progreso,
    desde: ventana.desde,
    hasta: ventana.hasta,
  };
}

// ---------------------------------------------------------------------------
// Datos del negocio y página pública (cada campo se elige a mano: nada interno se filtra)
// ---------------------------------------------------------------------------

export function mapearNegocio(registro: ConfiguracionNegocio | null, nombrePorDefecto: string) {
  return {
    nombreComercial: registro?.nombreComercial ?? nombrePorDefecto,
    descripcionSeo: registro?.descripcionSeo ?? null,
    direccion: registro?.direccion ?? null,
    ciudad: registro?.ciudad ?? null,
    barrio: registro?.barrio ?? null,
    telefono: registro?.telefono ?? null,
    whatsapp: registro?.whatsapp ?? null,
    horarios: registro?.horarios ?? null,
    urlGoogleMaps: registro?.urlGoogleMaps ?? null,
    instagramUrl: registro?.instagramUrl ?? null,
    facebookUrl: registro?.facebookUrl ?? null,
    tiktokUrl: registro?.tiktokUrl ?? null,
    horaLimiteReservaHoy: registro?.horaLimiteReservaHoy ?? null,
    horaLimiteEntregaMascota: registro?.horaLimiteEntregaMascota ?? null,
  };
}

const urlImagen = (archivo: string | null) => urlPublica(URL_IMAGENES_CATALOGO, archivo);

export interface PromocionDeItem {
  nombre: string;
  tipoDescuento: TipoDescuento;
  precioPromocional: number | null;
}

export function mapearItemPublico(
  item: {
    id: number;
    nombre: string;
    descripcion: string | null;
    imagenUrl: string | null;
    precio: Prisma.Decimal;
  },
  promocion: PromocionDeItem | null,
  duracionMinutos: number,
) {
  return {
    id: item.id,
    nombre: item.nombre,
    descripcion: item.descripcion,
    precio: item.precio.toNumber(),
    imagenUrl: urlImagen(item.imagenUrl),
    // Tiempo de agenda, para calcular las horas libres.
    duracionMinutos,
    promocion,
  };
}

export function mapearProductoPublico(
  producto: Producto & { categoria: CategoriaProducto },
  promocion: PromocionDeItem | null,
) {
  const disponibilidad =
    producto.stockActual === 0
      ? ('AGOTADO' as const)
      : producto.stockActual <= producto.stockMinimo
        ? ('ULTIMAS_UNIDADES' as const)
        : ('DISPONIBLE' as const);
  return {
    id: producto.id,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    categoriaId: producto.categoriaId,
    categoria: producto.categoria.nombre,
    precio: producto.precioVenta.toNumber(),
    imagenUrl: urlImagen(producto.imagenUrl),
    disponibilidad,
    promocion,
  };
}

export function mapearPromocionPublica(promocion: Promocion, itemNombre: string | null) {
  return {
    id: promocion.id,
    nombre: promocion.nombre,
    descripcion: promocion.descripcion,
    tipoDescuento: promocion.tipoDescuento,
    valor: promocion.tipoDescuento === 'DOS_POR_UNO' ? null : promocion.valor.toNumber(),
    aplicaA: promocion.aplicaA,
    itemNombre,
    fechaFin: promocion.fechaFin ? fechaADia(promocion.fechaFin) : null,
  };
}

export function mapearCampanaPublica(campana: CampanaFidelizacion) {
  return {
    id: campana.id,
    titulo: campana.titulo,
    descripcion: campana.descripcion,
    recompensa: campana.recompensaDescripcion,
    tipoMeta: campana.tipoMeta,
    valorMeta: campana.valorMeta.toNumber(),
    periodicidad: campana.periodicidad,
    alcance: campana.alcance,
    fechaInicio: campana.fechaInicio ? fechaADia(campana.fechaInicio) : null,
    fechaFin: campana.fechaFin ? fechaADia(campana.fechaFin) : null,
  };
}

export function mapearProgresoPublico(
  campana: CampanaFidelizacion,
  progreso: ProgresoCalculado,
  ventana: { desde: Date; hasta: Date },
) {
  return {
    id: campana.id,
    titulo: campana.titulo,
    recompensa: campana.recompensaDescripcion,
    tipoMeta: campana.tipoMeta,
    periodicidad: campana.periodicidad,
    acumulado: progreso.acumulado,
    meta: progreso.meta,
    faltante: progreso.faltante,
    porcentaje: progreso.porcentaje,
    estado: progreso.estado,
    periodoDesde: diaDeNegocio(ventana.desde),
    // El histórico no vence: no tiene fecha de cierre.
    periodoHasta: campana.periodicidad === 'HISTORICO' ? null : diaDeNegocio(ventana.hasta),
  };
}

// ---------------------------------------------------------------------------
// Galería pública "Transformaciones y videos"
// ---------------------------------------------------------------------------

const urlImagenGaleria = (archivo: string | null) => urlPublica(URL_IMAGENES_GALERIA, archivo);

function datosVideo(videoUrl: string | null) {
  const video = videoUrl ? analizarEnlaceVideo(videoUrl) : null;
  return {
    videoUrl: video ? videoUrl : null,
    plataforma: video?.plataforma ?? null,
    youtubeId: video?.youtubeId ?? null,
    vertical: video?.vertical ?? false,
  };
}

// Vista pública: sin estados internos ni nombres de archivo.
export function mapearPublicacionPublica(publicacion: PublicacionGaleria) {
  return {
    id: publicacion.id,
    tipo: publicacion.tipo,
    titulo: publicacion.titulo,
    descripcion: publicacion.descripcion,
    imagenAntesUrl: urlImagenGaleria(publicacion.imagenAntesRuta),
    imagenDespuesUrl: urlImagenGaleria(publicacion.imagenDespuesRuta),
    miniaturaUrl: urlImagenGaleria(publicacion.miniaturaRuta),
    ...datosVideo(publicacion.videoUrl),
  };
}

// Vista del panel: incluye estado, orden y si ya se puede publicar.
export function mapearPublicacionGaleria(publicacion: PublicacionGaleria) {
  return {
    ...mapearPublicacionPublica(publicacion),
    orden: publicacion.orden,
    visiblePublico: publicacion.visiblePublico,
    activo: publicacion.activo,
    // Antes y Después solo se publica con las dos fotos.
    completa:
      publicacion.tipo === 'VIDEO'
        ? publicacion.videoUrl !== null
        : publicacion.imagenAntesRuta !== null && publicacion.imagenDespuesRuta !== null,
    creadoEn: publicacion.creadoEn,
    actualizadoEn: publicacion.actualizadoEn,
  };
}

// Lista pública del muro: sin campaña, orden, estados ni fechas internas.
export function mapearGanadorPublico(ganador: PublicacionGanador) {
  return {
    id: ganador.id,
    nombreGanador: ganador.nombreGanador,
    nombreMascota: ganador.nombreMascota,
    premio: ganador.premio,
    categoriaPeriodo: ganador.categoriaPeriodo,
    etiquetaPeriodo: ganador.etiquetaPeriodo,
    mensaje: ganador.mensaje,
    imagenUrl: urlPublica(URL_IMAGENES_GANADORES, ganador.imagenRuta),
    fechaEntrega: fechaADia(ganador.fechaEntrega),
  };
}

export function mapearGanador(ganador: PublicacionGanador) {
  const visibleHasta = ganador.visibleHasta ? fechaADia(ganador.visibleHasta) : null;
  return {
    ...mapearGanadorPublico(ganador),
    visibleHasta,
    // Ya pasó su último día: sigue guardada, pero no sale en la página.
    expirado: visibleHasta !== null && visibleHasta < diaDeNegocio(),
    campanaId: ganador.campanaId,
    autorizacionCliente: ganador.autorizacionCliente,
    orden: ganador.orden,
    visiblePublico: ganador.visiblePublico,
    activo: ganador.activo,
    creadoEn: ganador.creadoEn,
    actualizadoEn: ganador.actualizadoEn,
  };
}

type TrabajadorDeCita = { id: number; nombrePublico: string; fotoRuta: string | null; usuarioId: number } | null;
type CitaBase = Prisma.CitaGetPayload<{ include: { servicios: true } }> & { trabajador: TrabajadorDeCita };
export type CitaCompleta = CitaBase & { gestionadoPor: { id: number; nombreCompleto: string } | null };

// Resumen que recibe el público al crear su solicitud: sin datos personales ni de gestión.
export function mapearCitaCreada(cita: CitaBase) {
  return {
    codigo: cita.codigo,
    estado: cita.estado,
    fechaSolicitada: fechaADia(cita.fechaSolicitada),
    // Solo el nombre visible del profesional asignado.
    trabajador: cita.trabajador ? { nombrePublico: cita.trabajador.nombrePublico } : null,
    nombreMascota: cita.nombreMascota,
    servicios: cita.servicios.map((servicio) => servicio.nombre),
    paquete: cita.paqueteNombre,
    estimado: cita.estimado.toNumber(),
    duracionMinutos: cita.duracionMinutos,
  };
}

export function mapearCita(cita: CitaCompleta) {
  return {
    id: cita.id,
    ...mapearCitaCreada(cita),
    nombreCliente: cita.nombreCliente,
    telefono: cita.telefono,
    documentoCliente: cita.documentoCliente,
    especie: cita.especie,
    tamano: cita.tamano,
    observaciones: cita.observaciones,
    paqueteId: cita.paqueteId,
    serviciosDetalle: cita.servicios.map((servicio) => ({
      servicioId: servicio.servicioId,
      nombre: servicio.nombre,
      precio: servicio.precio.toNumber(),
    })),
    horaConfirmada: cita.horaConfirmada,
    trabajador: mapearTrabajadorDeCita(cita.trabajador),
    notasInternas: cita.notasInternas,
    gestionadoPor: cita.gestionadoPor,
    ordenServicioId: cita.ordenServicioId,
    creadoEn: cita.creadoEn,
    actualizadoEn: cita.actualizadoEn,
  };
}

// ---------------------------------------------------------------------------
// Trabajadores
// ---------------------------------------------------------------------------

const urlFotoTrabajador = (ruta: string | null) => urlPublica(URL_IMAGENES_TRABAJADORES, ruta);

export type TrabajadorCompleto = Prisma.PerfilTrabajadorGetPayload<{
  include: { usuario: { include: { rol: true } }; horarios: true };
}>;

// Única forma en que un trabajador sale en la página pública: sin documento, teléfono, correo ni rol.
export function mapearTrabajadorPublico(perfil: {
  id: number;
  nombrePublico: string;
  especialidad: string | null;
  descripcion: string | null;
  fotoRuta: string | null;
}) {
  return {
    id: perfil.id,
    nombrePublico: perfil.nombrePublico,
    especialidad: perfil.especialidad,
    descripcion: perfil.descripcion,
    fotoUrl: urlFotoTrabajador(perfil.fotoRuta),
  };
}

export function mapearTrabajador(perfil: TrabajadorCompleto) {
  return {
    ...mapearTrabajadorPublico(perfil),
    documento: perfil.documento,
    telefono: perfil.telefono,
    atiendeCitas: perfil.atiendeCitas,
    usuario: mapearUsuario(perfil.usuario),
    horarios: [...perfil.horarios]
      .sort((a, b) => a.diaSemana - b.diaSemana)
      .map(({ diaSemana, horaInicio, horaFin, almuerzoInicio, almuerzoFin }) => ({
        diaSemana,
        horaInicio,
        horaFin,
        almuerzoInicio,
        almuerzoFin,
      })),
    creadoEn: perfil.creadoEn,
    actualizadoEn: perfil.actualizadoEn,
  };
}

// Referencia del trabajador dentro de una cita del panel.
export function mapearTrabajadorDeCita(
  perfil: { id: number; nombrePublico: string; fotoRuta: string | null; usuarioId: number } | null,
) {
  return perfil
    ? { id: perfil.id, nombrePublico: perfil.nombrePublico, fotoUrl: urlFotoTrabajador(perfil.fotoRuta), usuarioId: perfil.usuarioId }
    : null;
}

type AnimalConFotos = Prisma.AnimalAdopcionGetPayload<{ include: { fotos: true } }>;

const urlFotoAdopcion = (ruta: string) => urlConPrefijo(URL_IMAGENES_ADOPCION, ruta);

const datosAnimal = (animal: AnimalConFotos) => ({
  id: animal.id,
  nombre: animal.nombre,
  especie: animal.especie,
  tamano: animal.tamano,
  sexo: animal.sexo,
  edadAproximada: animal.edadAproximada,
  raza: animal.raza,
  vacunado: animal.vacunado,
  esterilizado: animal.esterilizado,
  descripcion: animal.descripcion,
});

// Vitrina pública: sin estado, orden ni fechas. La primera imagen es la portada.
export function mapearAnimalPublico(animal: AnimalConFotos) {
  return { ...datosAnimal(animal), imagenes: animal.fotos.map((foto) => urlFotoAdopcion(foto.ruta)) };
}

export function mapearAnimalAdopcion(animal: AnimalConFotos) {
  return {
    ...datosAnimal(animal),
    fotos: animal.fotos.map((foto) => ({ id: foto.id, url: urlFotoAdopcion(foto.ruta) })),
    estado: animal.estado,
    orden: animal.orden,
    visiblePublico: animal.visiblePublico,
    activo: animal.activo,
    creadoEn: animal.creadoEn,
    actualizadoEn: animal.actualizadoEn,
  };
}

export const urlPortadaNoticia = (ruta: string | null) => urlPublica(URL_IMAGENES_NOTICIAS, ruta);

// Tarjeta pública: sin id, orden, estados, rutas internas ni relaciones.
// Imagen: portada, si no la miniatura de YouTube, si no la primera foto adicional.
export function mapearNoticiaResumen(noticia: Noticia & { imagenes: ImagenNoticia[] }) {
  const youtubeId = datosVideo(noticia.videoUrl).youtubeId;
  const primera = noticia.imagenes[0]?.ruta ?? null;
  return {
    slug: noticia.slug,
    titulo: noticia.titulo,
    resumen: noticia.resumen,
    imagenUrl: urlPortadaNoticia(noticia.imagenRuta ?? (youtubeId ? null : primera)),
    youtubeId: noticia.imagenRuta ? null : youtubeId,
    fechaPublicacion: fechaADia(noticia.fechaPublicacion),
  };
}

export const videoPublicoNoticia = (videoUrl: string | null) => {
  const video = datosVideo(videoUrl);
  return video.videoUrl ? video : null;
};
