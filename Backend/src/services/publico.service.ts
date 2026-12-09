import type { Promocion, TipoItemVenta } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import type { ConsultarFidelizacionInput } from '../schemas/publico.schema.js';
import { estaVigenteCampana } from '../utils/fidelizacion.js';
import { limitesVencimiento } from '../utils/inventario.js';
import { calcularDescuento, cubreItem, estaVigente } from '../utils/promociones.js';
import { calcularProgresoDePropietario } from './fidelizacion.service.js';
import {
  mapearCampanaPublica,
  mapearItemPublico,
  mapearProductoPublico,
  mapearProgresoPublico,
  mapearPromocionPublica,
  duracionPaquete,
} from './mapeos.js';
import { hayAnimalesPublicos } from './adopcion.service.js';
import { listarPublicacionesPublicas } from './galeria.service.js';
import { listarGanadoresPublicos } from './ganadores.service.js';
import { obtenerNegocio } from './negocio.service.js';

const MENSAJE_SIN_RESULTADOS =
  'No encontramos compras asociadas a ese documento. Verifica el número o pregúntanos en la tienda.';

// Todo lo que se publica debe estar activo Y marcado como visible.
const PUBLICADO = { activo: true, visiblePublico: true } as const;

export async function obtenerCatalogo(instante: Date = new Date()) {
  const { hoy } = limitesVencimiento(instante);
  const [negocio, servicios, paquetes, productos, promociones, campanas, galeria, ganadores] = await Promise.all([
    obtenerNegocio(),
    prisma.servicio.findMany({ where: PUBLICADO, orderBy: { nombre: 'asc' } }),
    // Un paquete con algún servicio inactivo no se puede vender, así que no se publica.
    prisma.paquete.findMany({
      where: { ...PUBLICADO, servicios: { every: { servicio: { activo: true } } } },
      include: { servicios: { include: { servicio: true } } },
      orderBy: { nombre: 'asc' },
    }),
    prisma.producto.findMany({
      where: {
        ...PUBLICADO,
        categoria: { activo: true },
        OR: [{ fechaVencimiento: null }, { fechaVencimiento: { gte: hoy } }],
      },
      include: { categoria: true },
      orderBy: { nombre: 'asc' },
    }),
    prisma.promocion.findMany({ where: PUBLICADO, orderBy: { nombre: 'asc' } }),
    prisma.campanaFidelizacion.findMany({ where: PUBLICADO, orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }] }),
    // Galería pública (contenido explícito del administrador, nunca fotos privadas de mascotas).
    listarPublicacionesPublicas(),
    listarGanadoresPublicos(),
  ]);

  const publicados: Record<TipoItemVenta, Map<number, string>> = {
    SERVICIO: new Map(servicios.map((s) => [s.id, s.nombre])),
    PAQUETE: new Map(paquetes.map((p) => [p.id, p.nombre])),
    PRODUCTO: new Map(productos.map((p) => [p.id, p.nombre])),
  };

  // Vigentes y, si apuntan a un ítem, solo cuando ese ítem también es público.
  const vigentes = promociones.filter(
    (promocion) =>
      estaVigente(promocion, instante) &&
      (promocion.aplicaA === 'GENERAL' ||
        (promocion.referenciaId !== null && publicados[promocion.aplicaA].has(promocion.referenciaId))),
  );

  // La promoción que más rebaja una unidad; si ninguna rebaja el precio (2x1), la primera que lo cubre.
  const mejorPromocion = (tipo: TipoItemVenta, id: number, precio: Parameters<typeof calcularDescuento>[1]) => {
    let mejor: { promocion: Promocion; total: ReturnType<typeof calcularDescuento>['total'] } | null = null;
    for (const promocion of vigentes) {
      if (!cubreItem(promocion, { tipo, id })) continue;
      const { total } = calcularDescuento(promocion, precio, 1);
      if (!mejor || total.lessThan(mejor.total)) mejor = { promocion, total };
    }
    if (!mejor) return null;
    return {
      nombre: mejor.promocion.nombre,
      tipoDescuento: mejor.promocion.tipoDescuento,
      precioPromocional: mejor.total.lessThan(precio) ? mejor.total.toNumber() : null,
    };
  };

  const categorias = new Map(productos.map((p) => [p.categoria.id, p.categoria.nombre]));

  const { horaLimiteEntregaMascota: _soloPanel, ...negocioPublico } = negocio;
  return {
    // La hora límite de entrega solo la usa el panel (mensaje de confirmación).
    negocio: negocioPublico,
    servicios: servicios.map((s) => mapearItemPublico(s, mejorPromocion('SERVICIO', s.id, s.precio), s.duracionMinutos)),
    paquetes: paquetes.map((p) => ({
      ...mapearItemPublico(p, mejorPromocion('PAQUETE', p.id, p.precio), duracionPaquete(p)),
      servicios: p.servicios.map((relacion) => relacion.servicio.nombre).sort((a, b) => a.localeCompare(b, 'es')),
    })),
    promociones: vigentes.map((promocion) =>
      mapearPromocionPublica(
        promocion,
        promocion.aplicaA === 'GENERAL' || promocion.referenciaId === null
          ? null
          : (publicados[promocion.aplicaA].get(promocion.referenciaId) ?? null),
      ),
    ),
    campanas: campanas.filter((c) => estaVigenteCampana(c, instante)).map(mapearCampanaPublica),
    categorias: [...categorias.entries()]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    productos: productos.map((p) => mapearProductoPublico(p, mejorPromocion('PRODUCTO', p.id, p.precioVenta))),
    galeria,
    ganadores,
  };
}

// Consultor por documento: solo devuelve el primer nombre y el avance en campañas publicadas.
export async function consultarFidelizacion({ documento }: ConsultarFidelizacionInput, instante: Date = new Date()) {
  const propietario = await prisma.propietario.findUnique({
    where: { documento },
    select: { id: true, nombreCompleto: true, activo: true },
  });
  if (!propietario || !propietario.activo) {
    return { encontrado: false as const, mensaje: MENSAJE_SIN_RESULTADOS };
  }
  const resultados = await calcularProgresoDePropietario(propietario.id, { instante, soloPublicas: true });
  return {
    encontrado: true as const,
    nombre: propietario.nombreCompleto.trim().split(/\s+/)[0] ?? '',
    campanas: resultados.map(({ campana, progreso, ventana }) => mapearProgresoPublico(campana, progreso, ventana)),
  };
}

export async function construirSitemap(): Promise<string> {
  const base = env.FRONTEND_URL.replace(/\/+$/, '').replace(/&/g, '&amp;');
  // /adopcion solo se ofrece a los buscadores cuando tiene animales que mostrar.
  const rutas = [{ ruta: '/', prioridad: '1.0' }];
  if (await hayAnimalesPublicos()) rutas.push({ ruta: '/adopcion', prioridad: '0.8' });
  const urls = rutas.map(
    ({ ruta, prioridad }) => `  <url>
    <loc>${base}${ruta}</loc>
    <changefreq>daily</changefreq>
    <priority>${prioridad}</priority>
  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}
