# ARQUITECTURA — Perruquería Amor y Vida
**Versión:** 1.2  
**Proyecto:** Perruquería Amor y Vida  
**Patrón:** Monorepo Full-Stack (`Backend` + `Frontend`) conectado a una única base de datos MySQL.  
**Regla obligatoria de módulos:** **100% ES Modules (`"type": "module"`)** en todo el monorepo. Queda estrictamente prohibido el uso de `require()`, `module.exports` o sintaxis CommonJS.

---

## 1. Stack Tecnológico

### Monorepo y Base
* **Gestor de workspaces:** `npm workspaces` (`"workspaces": ["Backend", "Frontend"]` en el `package.json` raíz).
* **Lenguaje:** TypeScript (modo estricto) en `Backend` y `Frontend`.

### Backend (`Backend/`)
* **Runtime y Framework:** Node.js (v20+) + `express` (ESM puro).
* **ORM y Base de Datos:** `"prisma": "^6.19.3"` + `@prisma/client` (`^6.19.3`) conectado a **MySQL 8+**.
* **Validación:** `zod` (esquemas en `Backend/src/schemas`).
* **Seguridad y Autenticación:** `bcrypt`, `jsonwebtoken` (JWT), `helmet`, `cors`, `express-rate-limit`.
* **Carga de archivos:** `multer` (consentimientos informados y fotos de mascotas y visitas en carpeta privada; imágenes de catálogo en carpeta pública).
* **Ejecución en desarrollo:** `tsx` (soporte nativo para TypeScript + ESM).
* **Pruebas:** `vitest` + `supertest`.

### Frontend (`Frontend/`)
* **Librería UI y Bundler:** `react` + `vite` (TypeScript ESM).
* **Enrutamiento:** `react-router-dom` (rutas públicas + rutas privadas protegidas por permisos en `Frontend/src/routes`).
* **Estilos y Utilidades:** `tailwindcss`, `tailwind-merge`, `clsx` (helper `cn()` en `Frontend/src/utils`) e iconos `lucide-react`.
* **Validación y Formularios:** `zod` (esquemas en `Frontend/src/schemas`) + `react-hook-form` + `@hookform/resolvers`.
* **Peticiones y Estado de Servidor:** `axios` (servicios en `Frontend/src/services`) + `@tanstack/react-query`.
* **Gráficos del Dashboard:** `recharts`.

---

## 2. Estructura del Monorepo

```text
perruqueria-amor-y-vida/
├── package.json                        # Workspaces: ["Backend", "Frontend"] y scripts globales (dev, build, typecheck, test)
├── PRD.md
├── ARQUITECTURA.md
├── BD.md                               # Temporal: se elimina al migrar Backend/prisma/schema.prisma
├── CLAUDE.md
├── Backend/
│   ├── prisma/
│   │   ├── schema.prisma               # Fuente de verdad del esquema MySQL (Prisma ^6.19.3)
│   │   ├── migrations/
│   │   └── seed.ts                     # Semillas: permisos, roles base, admin, servicios, categorías y config negocio
│   ├── uploads/
│   │   ├── publico/catalogo/           # Imágenes visibles en la vitrina pública
│   │   ├── publico/galeria/            # Fotos Antes/Después y portadas de video de la galería pública
│   │   ├── publico/ganadores/            # Fotos del Muro de Ganadores
│   │   ├── publico/adopcion/             # Fotos de animales en adopción
│   │   ├── publico/noticias/             # Portadas de noticias y consejos
│   │   └── privado/                    # NUNCA servido estáticamente
│   │       ├── consentimientos/        # PDFs/fotos de consentimientos informados
│   │       ├── fotos-mascotas/         # Foto de perfil de cada mascota
│   │       └── fotos-visitas/          # Foto opcional de cada orden de servicio
│   ├── tests/                          # Pruebas automatizadas con Vitest + Supertest
│   ├── src/
│   │   ├── config/                     # env.ts (Zod), prisma.ts, multer.ts, cors.ts
│   │   ├── controllers/                # Controladores HTTP por dominio
│   │   ├── errors/                     # Clases de error personalizadas (AppError, NotFoundError, UnauthorizedError, etc.)
│   │   ├── middlewares/                # auth.middleware.ts (JWT), rbac.middleware.ts, validate.middleware.ts, error.middleware.ts
│   │   ├── routes/                     # Rutas Express (index.ts + un archivo por módulo + publico.routes.ts)
│   │   ├── schemas/                    # Esquemas Zod de validación de entrada (body, params, query) por módulo
│   │   ├── services/                   # Lógica de negocio, transacciones Prisma y motor de fidelización
│   │   ├── types/                      # Tipos e interfaces TypeScript (Request extendido con usuario/permisos, DTOs)
│   │   ├── utils/                      # Helpers (jwt.ts, hash.ts con bcrypt, fechas de periodos de fidelización, respuestas)
│   │   ├── app.ts                      # Configuración de Express, middlewares globales y montaje de rutas
│   │   └── server.ts                   # Arranque del servidor HTTP y manejo de cierre limpio
│   ├── .env
│   ├── .env.test                       # Variables y DATABASE_URL aislada para pruebas
│   ├── vitest.config.ts                # Configuración de Vitest (ESM + TypeScript)
│   ├── package.json                    # "type": "module", "prisma": "^6.19.3"
│   └── tsconfig.json
└── Frontend/
    ├── public/                         # Recursos estáticos (logo, favicon, robots.txt)
    ├── src/
    │   ├── components/                 # Componentes UI reutilizables (Button, Input, Modal, Table, BadgeBravo, SeoHead, etc.)
    │   ├── config/                     # env.ts (URL de API), constantes de permisos, configuración global y creditos.ts (firma del desarrollador en el pie público; no editable desde el panel)
    │   ├── context/                    # AuthContext.tsx (usuario autenticado, JWT y lista de permisos activos)
    │   ├── features/                   # Componentes y lógica específica agrupada por módulo de negocio
    │   │   ├── auth/
    │   │   ├── dashboard/
    │   │   ├── propietarios/
    │   │   ├── mascotas/
    │   │   ├── servicios/
    │   │   ├── paquetes/
    │   │   ├── promociones/
    │   │   ├── ordenes/
    │   │   ├── inventario/
    │   │   ├── ventas/
    │   │   ├── fidelizacion/
    │   │   ├── usuarios/
    │   │   ├── roles/
    │   │   ├── configuracion/          # Datos públicos del negocio para vitrina y SEO local
    │   │   ├── galeria/                # CRUD de la galería pública (Antes/Después y videos)
    │   │   ├── ganadores/              # CRUD del Muro de Ganadores
    │   │   ├── adopcion/               # Tarjetas y formulario de Adopción
    │   │   ├── noticias/               # Formulario, portada y recomendación de Noticias
    │   │   ├── citas/                  # Gestión de solicitudes de cita (tarjetas, confirmar, cancelar y marcar atendida)
    │   │   ├── trabajadores/           # Equipo: formulario de trabajador y editor de horario semanal
    │   │   └── publico/
    │   ├── hooks/                      # Custom hooks (useAuth, usePermiso, useDebounce, hooks de React Query por módulo)
    │   ├── layouts/                    # PublicLayout.tsx (navbar/footer vitrina) y PanelLayout.tsx (sidebar/menú móvil por permisos)
    │   ├── pages/                      # Vistas de alto nivel (públicas, login y panel administrativo)
    │   ├── routes/                     # AppRouter.tsx, ProtectedRoute.tsx (valida JWT y permiso requerido)
    │   ├── schemas/                    # Esquemas Zod para formularios del frontend
    │   ├── services/                   # api.ts (instancia Axios + interceptores JWT) y clientes HTTP por módulo
    │   ├── types/                      # Interfaces y tipos TypeScript de modelos, respuestas API y filtros
    │   ├── utils/                      # cn.ts (clsx + tailwind-merge), formateo de moneda COP, fechas y helpers
    │   ├── App.tsx
    │   ├── index.css                   # Directivas de Tailwind CSS
    │   └── main.tsx
    ├── .env
    ├── package.json                    # "type": "module"
    └── tsconfig.json
```

---

## 3. Modelo de Base de Datos (MySQL + Prisma `^6.19.3`)
* El diseño detallado inicial de las tablas, relaciones y enums se encuentra en **`BD.md`** (incluyendo roles/permisos dinámicos y configuración pública del negocio para SEO local).
* Una vez creado y migrado `Backend/prisma/schema.prisma`, el archivo `BD.md` se eliminará y **`schema.prisma`** quedará como la única fuente de verdad del esquema de base de datos.

---

## 4. Contrato de API REST (Endpoints Principales)

* **Públicos (sin JWT):**
  * `GET /api/publico/catalogo` — Servicios, paquetes, promociones vigentes, campañas, datos públicos del negocio (incluidas las redes sociales), productos con `visible_publico = true` y `activo = true`, y `galeria`: publicaciones activas, visibles y completas (Antes y Después solo con las dos fotos), en su `orden`, sin estados internos ni nombres de archivo. También `ganadores`: máximo 12 publicaciones activas y visibles del Muro de Ganadores, por `orden` y `fechaEntrega` descendente.
  * `POST /api/publico/fidelizacion/consultar` — Recibe `{ documento }`, aplica `rate-limit` (10 consultas cada 10 minutos por IP; detrás de un proxy hay que configurar `trust proxy`), retorna únicamente primer nombre y avance/faltante en campañas activas y visibles al público.
  * `POST /api/publico/citas` — Solicitud de cita **solo de escritura**. Rate limit propio (5 solicitudes por hora por IP, cuenta también las inválidas) y campo trampa `sitioWeb` (si llega lleno responde 201 igual, sin guardar nada). Valida con Zod: nombre, WhatsApp (10 dígitos, misma normalización de propietarios), documento opcional (6–10 dígitos), mascota (`especie` PERRO/GATO, `tamano` PEQUENO/MEDIANO/GRANDE), observaciones, fecha entre hoy y hoy + 60 días (`America/Bogota`). La cita es una **solicitud por día**, sin franja, hora ni topes. Si la fecha es hoy y ya llegó `horaLimiteReservaHoy`, responde 400. **Con equipo configurado** acepta `trabajadorId` opcional: valida que trabaje ese día y, para hoy, que no haya cerrado su día; si se omite ("cualquier profesional") asigna a quien cumpla eso y tenga menos citas `PENDIENTE` o `CONFIRMADA` en esa fecha; si nadie cumple responde 400. Sin equipo queda sin asignar. (La columna `franja` sigue en la base con un valor de relleno que no se muestra.) Uno o varios servicios **o** un paquete, activos y públicos. El estimado usa el mismo precio con promoción del catálogo público y se congela por servicio en `cita_servicios`. Responde solo `{ codigo, estado, fechaSolicitada, trabajador: { nombrePublico } | null, nombreMascota, servicios, paquete, estimado, duracionMinutos }`; nunca consulta la tabla de propietarios ni expone otras citas.
  * `GET /api/publico/trabajadores` — Profesionales que aparecen en `/agendar` (cuenta activa, `atiendeCitas` y al menos un día de trabajo). Devuelve **solo** `{ id, nombrePublico, especialidad, descripcion, fotoUrl, diasAtencion, cerradoHoy }` (`diasAtencion`: `1 = lunes … 7 = domingo`, sin horas); nunca documento, teléfono, correo, rol ni citas.
  * `GET /sitemap.xml` — Sitemap dinámico con las rutas públicas indexables para Google.
* **Datos del negocio (JWT + `configuracion.gestionar`):** `GET|PUT /api/negocio` (registro único de `configuracion_negocio`; WhatsApp en formato internacional; `instagramUrl`, `facebookUrl` y `tiktokUrl` opcionales, vacío = `null`, solo `https://` del dominio de cada red: `instagram.com`, `facebook.com`/`fb.com`, `tiktok.com`, validado en `Backend/src/utils/enlaces.ts`).
* **Galería pública "Transformaciones y videos" (JWT + `configuracion.gestionar`, solo Administrador):** modelo `PublicacionGaleria` (`publicaciones_galeria`): `tipo` `ANTES_DESPUES | VIDEO` (inmutable), `titulo`, `descripcion`, `orden`, `visiblePublico`, `activo`, `imagenAntesRuta`, `imagenDespuesRuta`, `videoUrl` (solo enlace externo https de YouTube, YouTube Shorts, Instagram Reels o TikTok; nunca se suben videos) y `miniaturaRuta` (portada opcional para Instagram/TikTok). Sin relación con mascotas ni órdenes.
  * `GET|POST /api/galeria`, `GET|PUT|DELETE /api/galeria/:id` (borrado físico junto con sus archivos), `PATCH /api/galeria/:id/estado` (`activo` y/o `visiblePublico`) y `PUT /api/galeria/orden` (`{ ids }` con todas las publicaciones; se guarda en una transacción).
  * `POST|DELETE /api/galeria/:id/imagen/:campo` con `campo` = `antes | despues` (Antes y Después) o `miniatura` (Video). Campo multipart `imagen_galeria`: `JPG`, `JPEG`, `PNG` o `WEBP` hasta 5 MB, firma binaria verificada, nombre generado y borrado del archivo anterior. Se guardan en `uploads/publico/galeria` y se sirven en `/uploads/galeria/...`.
  * Panel: `/panel/galeria` (crear, editar, mostrar/ocultar, activar, ordenar con flechas y eliminar). Las fotos se reducen en el navegador a máx. 1600 px antes de subirlas.
  * Página pública: sección `#galeria` con deslizador Antes/Después accesible (puntero y teclado) y videos: YouTube con fachada (portada de `i.ytimg.com`) que carga el iframe de `www.youtube-nocookie.com` solo al hacer clic; Instagram y TikTok se abren en pestaña nueva. Si el sitio se publica con CSP, permitir `frame-src https://www.youtube-nocookie.com` e `img-src https://i.ytimg.com`.
* **Muro de Ganadores (JWT + `configuracion.gestionar`):** modelo `PublicacionGanador` (`publicaciones_ganadores`): `nombreGanador`, `nombreMascota`, `premio`, `categoriaPeriodo` (`SEMANAL | MENSUAL | ANUAL | RETO`), `etiquetaPeriodo`, `campanaId` (opcional, `SetNull`), `mensaje`, `imagenRuta`, `fechaEntrega` (no futura; por defecto hoy), `autorizacionCliente` (obligatoria al crear), `visibleHasta` (opcional; último día inclusive en la página según `America/Bogota`, no anterior a `fechaEntrega`; `null` = sin límite), `orden`, `visiblePublico` y `activo`. Se escribe a mano: nunca toma datos de propietarios.
  * `GET|POST /api/ganadores`, `GET|PUT|DELETE /api/ganadores/:id` (borrado físico junto con su foto), `PATCH /:id/estado`, `PUT /api/ganadores/orden` y `POST|DELETE /:id/imagen` (campo `imagen_ganador`, misma validación de la galería, en `uploads/publico/ganadores`). Las publicaciones nuevas quedan de primeras.
  * El catálogo público excluye las publicaciones cuya `visibleHasta` ya pasó (antes de aplicar el máximo de 12); siguen en el panel con `expirado: true`.
  * La respuesta pública no incluye `campanaId`, estados, orden, `visibleHasta` ni fechas internas.
  * Panel: `/panel/ganadores`. El selector de campaña solo aparece si el usuario también puede consultar fidelización. Página pública: sección `#ganadores` debajo de `#premios`; se oculta si no hay publicaciones.
* **Adopción de animales (JWT + `configuracion.gestionar`):** vitrina informativa, sin solicitudes ni reservas en la web. Modelos `AnimalAdopcion` (`animales_adopcion`, separado de `Mascota`; reutiliza `Especie` y `TamanoMascota`; `estado` `DISPONIBLE | ADOPTADO`) y `FotoAdopcion` (`fotos_adopcion`, la de menor `orden` es la portada).
  * `GET|POST /api/adopcion`, `GET|PUT|DELETE /api/adopcion/:id`, `PATCH /:id/estado` (`estado`, `visiblePublico`, `activo`) y `PUT /api/adopcion/orden`. El borrado es físico y elimina todos los archivos del animal.
  * Fotos: `POST /:id/fotos` (campo `foto_adopcion`, una por petición, máximo 5; JPG/PNG/WEBP hasta 5 MB con firma binaria), `PUT /:id/fotos/orden` y `DELETE /:id/fotos/:fotoId`, en `uploads/publico/adopcion`.
  * Público: `GET /api/publico/adopcion` (límite de 60 consultas cada 10 minutos por IP) devuelve solo `DISPONIBLE`, visibles y activos, con `imagenes` y sin estado, orden ni fechas. No forma parte de `/api/publico/catalogo`. `sitemap.xml` incluye `/adopcion` solo cuando hay disponibles.
  * Panel: `/panel/adopcion`; las fotos se comprimen en el navegador (máx. 1600 px). Si al crear falla alguna subida, el animal se conserva y solo se reintentan las fotos. Página pública: ruta propia `/adopcion` (carga diferida, `MetaPublica`) con tarjetas, visor de fotos, "Preguntar por WhatsApp" y "Cómo llegar" (cada botón solo si hay dato; contacto tomado del catálogo). En `/` solo una franja compacta entre productos y ubicación. El enlace "Adopción" va en la barra superior, el menú móvil y el pie; franja y enlaces se ocultan si no hay disponibles.
* **Noticias y consejos (JWT + `configuracion.gestionar`):** modelo `Noticia` (`noticias`): `titulo`, `slug` único (generado al crear, con sufijo si se repite; no cambia al editar), `resumen`, `contenido` en texto plano por párrafos, portada, `fechaPublicacion`, `orden`, `visiblePublico`, `activo` y como máximo una recomendación (`servicioId`, `paqueteId` o `productoId`, `SetNull`).
  * `GET|POST /api/noticias`, `GET /recomendables` (nombres de ítems activos), `GET|PUT|DELETE /api/noticias/:id` (borrado físico con su imagen), `PATCH /:id/estado`, `PUT /api/noticias/orden` y `POST|DELETE /:id/imagen` (campo `imagen_noticia`, JPG/PNG/WEBP hasta 5 MB con firma binaria, en `uploads/publico/noticias`).
  * Público (fuera del catálogo; límite compartido de 60 consultas cada 10 minutos por IP): `GET /api/publico/noticias?pagina&porPagina` (máx. 12) y `GET /api/publico/noticias/:slug`. Publicada = activa, visible y con fecha igual o anterior a hoy en Colombia; las programadas responden 404 y no entran al sitemap. Orden: fecha descendente y `orden` como desempate del mismo día.
  * **Video y fotos:** `videoUrl` opcional con la misma validación de la galería (YouTube, Shorts, Reels, TikTok) y tabla `imagenes_noticia` con hasta 5 fotos adicionales: `POST /api/noticias/:id/imagenes` (campo `foto_noticia`), `PUT /:id/imagenes/orden`, `DELETE /:id/imagenes/:imagenId`. Al eliminar la noticia se leen las rutas y se borran los archivos antes del `delete`. El detalle público añade `video` e `imagenes`; la tarjeta usa portada, miniatura de YouTube, primera foto o ícono. El gestor de fotos es `components/GestorFotos.tsx` (compartido con Adopción).
  * La recomendación (`tipo`, `id`, `nombre`, `precio`, `imagenUrl`, `promocion`) sigue las reglas del catálogo y se omite si el ítem deja de ser público.
  * Panel: `/panel/noticias`. Al crear con portada se guarda primero la noticia; si la imagen falla se conserva y solo se reintenta la subida. Público: `/noticias`, `/noticias/:slug` (compartir por WhatsApp; la recomendación lleva a `/agendar` o a WhatsApp) y franja de 3 recientes en `/`. El enlace "Noticias" es fijo en barra, menú y pie (la franja solo aparece si hay publicadas); "Ganadores" queda solo en el menú móvil y el pie. `sitemap.xml` incluye `/noticias` y cada artículo publicado.
  * Limitación: la vista previa de enlaces en WhatsApp y redes muestra los metadatos generales del sitio, porque esos rastreadores no ejecutan JavaScript.
* **Agendamiento de citas (JWT + `citas.gestionar`):** modelos `Cita` (`citas`, código único `CIT-XXXXXX` sin caracteres ambiguos) y `CitaServicio` (`cita_servicios`, nombre y precio congelados). Estados `PENDIENTE → CONFIRMADA | CANCELADA`, `CONFIRMADA → ATENDIDA | CANCELADA`; atendida y cancelada son finales. La migración crea el permiso y lo asigna a los roles que ya tenían `ordenes.gestionar`.
  * `GET /api/citas` (paginado; filtros `estado`, `desde`, `hasta`, `busqueda` por nombre, WhatsApp, mascota o código, `trabajadorId`, `mias=true` para las del usuario en sesión; `direccion` asc/desc), `GET /api/citas/trabajadores` (equipo para filtrar y asignar), `GET /api/citas/resumen` (`pendientes`, `hoy`, `proximas` en 7 días), `GET /api/citas/:id`.
  * `PATCH /api/citas/:id` con `accion`: `CONFIRMAR`, `CANCELAR`, `ATENDER` o `NOTAS` (no se reprograma ni se reasigna). Cada cambio registra `gestionadoPorId` y se escribe solo si el estado no cambió entretanto. `GET /api/citas/resumen` incluye además `horaLimiteEntregaMascota`.
  * `PATCH /api/citas/mi-dia` `{ cerrado }` (`citas.gestionar` y perfil de trabajador): cierra (`PerfilTrabajador.fechaCerrada` = hoy) o inicia el día propio. Solo bloquea solicitudes nuevas para hoy; las recibidas y las fechas futuras no cambian.
  * `PUT /api/negocio` acepta `horaLimiteReservaHoy` y `horaLimiteEntregaMascota` (`HH:mm` o vacío). El catálogo público expone solo la primera.
  * `POST /api/ordenes` acepta `citaId` opcional: en la misma transacción vincula `ordenServicioId` y marca la cita `ATENDIDA` (solo si estaba pendiente o confirmada y sin orden).
  * Panel: `/panel/citas` con las pestañas Pendientes por confirmar, Citas reservadas e Historial (Atendidas / Canceladas), filtro por profesional ("Mis citas" activo por defecto para quien es trabajador y no administrador), control "Cerrar día / Iniciar día" para quien tiene perfil de trabajador e insignia de pendientes en el menú. Pendiente: Confirmar y Cancelar; confirmada: Marcar atendida y Cancelar. Confirmar abre WhatsApp con la fecha y la hora límite de entrega; cancelar una pendiente abre WhatsApp avisando que no hay cupo, con enlace a `/agendar` en el dominio actual. Las notas internas existentes son de solo lectura. Si el navegador bloquea la pestaña se ofrece el enlace en la página.
  * Página pública: ruta `/agendar` (la portada y las tarjetas enlazan a `/agendar?servicio=ID` o `?paquete=ID`; `/#agendar` redirige) en tres pasos con resumen fijo en escritorio: servicios o paquete, profesional (o cualquiera) con los días que atiende, fecha, y datos. Advierte antes de enviar si ya pasó la hora límite, si el profesional cerró hoy o si ese día no atiende, y aclara que es una solicitud sujeta a confirmación por WhatsApp.
* **Equipo y agenda por disponibilidad (JWT + `usuarios.gestionar`):** modelos `PerfilTrabajador` (`perfiles_trabajador`, 1:1 con `Usuario`: `documento` único, `telefono`, `nombrePublico`, `especialidad`, `descripcion`, `fotoRuta`, `atiendeCitas`) y `HorarioTrabajador` (`horarios_trabajador`, un registro por día `1 = lunes … 7 = domingo` con entrada, salida y almuerzo opcional). La cuenta de acceso (correo, contraseña con `bcrypt`, rol, activo) es la del usuario: no se duplican cuentas. `Servicio.duracionMinutos` (15–480, pasos de 5, por defecto 60) y `Paquete.duracionMinutos` (opcional; si falta, suma de sus servicios). `Cita` guarda `trabajadorId`, `horaSolicitada` y `duracionMinutos`.
  * `GET|POST /api/trabajadores`, `GET /api/trabajadores/usuarios-disponibles`, `POST /api/trabajadores/vincular` (convierte un usuario existente), `GET|PUT /api/trabajadores/:id`, `PUT /:id/horario`, `PATCH /:id/estado` (activa o desactiva la cuenta; conserva siempre un administrador activo), `POST /:id/restablecer-password` y `POST|DELETE /:id/foto` (campo `foto_trabajador`, JPG/PNG/WEBP hasta 5 MB, en `uploads/publico/trabajadores/`).
  * La agenda no controla horas ni cupos: del horario semanal, en la página pública solo cuentan los días; las horas son referencia interna. Sin festivos ni vacaciones por ahora.
  * Panel: `/panel/trabajadores` ("Equipo", carga diferida) con tarjetas, formulario de cuenta, datos privados y perfil público, foto, contraseña, activar/desactivar y editor de horario semanal.
* **Autenticación:**
  * `POST /api/auth/login` — Valida credenciales (`bcrypt`), emite JWT (`jsonwebtoken`) y retorna perfil + lista de permisos del rol.
  * `GET /api/auth/me` — Verifica sesión actual y devuelve permisos actualizados.
* **Privados (requieren JWT + `requerirPermiso(...)`):**
  * `/api/roles` y `/api/permisos` — CRUD dinámico de roles y catálogo de permisos.
  * `/api/usuarios` — CRUD de usuarios, cambio de rol, activación/desactivación y reseteo de contraseña.
  * `/api/configuracion-negocio` — Edición de datos públicos del negocio (dirección, ciudad, horarios, WhatsApp, Google Maps y descripción SEO).
  * `/api/propietarios` — CRUD de clientes por documento e historial de compras/servicios.
  * `/api/mascotas` — CRUD de mascotas + `POST /api/mascotas/:id/consentimiento` y `GET /api/mascotas/:id/consentimiento` (descarga autenticada).
  * Foto de perfil de la mascota (`mascotas.gestionar`): `GET | PUT | DELETE /api/mascotas/:id/foto` (multipart, campo `foto`). Campos `mascotas.foto_ruta` y `foto_actualizada_en`; la ficha y el listado devuelven `fotoUrl` (ruta autenticada con `?v=` de versión) o `null`. No se puede subir a una mascota desactivada (sí ver o eliminar).
  * Foto de la visita: `PUT | DELETE /api/ordenes/:id/foto` (`ordenes.gestionar`) y `GET /api/ordenes/:id/foto` (`ordenes.gestionar` **o** `mascotas.gestionar`, para el historial de la ficha). Campos `ordenes_servicio.foto_ruta` y `foto_actualizada_en`; la orden devuelve `fotoUrl` y `admiteFoto` (falso si está cancelada). Una foto por visita.
  * `GET /api/mascotas/:id/historial` — visitas de la más reciente a la más antigua con fecha, estado, servicios y paquetes (con lo que incluyen), observaciones, totales y `fotoUrl`.
  * `/api/servicios`, `/api/paquetes`, `/api/promociones` — CRUD independiente.
  * `/api/ordenes` — CRUD de órdenes de servicio, cambio de estado y enlace a caja.
  * `/api/categorias-productos`, `/api/productos` — CRUD independiente y consulta de precios/stock.
  * `/api/ventas` — Registro atómico (`prisma.$transaction`) de cobros unificados, descuento de stock y detección automática de metas de fidelización alcanzadas. * `/api/fidelizacion` — `GET|POST /campanas`, `GET|PUT /campanas/:id`, `PATCH /campanas/:id/estado` (pausar/activar; sin DELETE), `GET /propietarios` (búsqueda de clientes), `GET /progreso/:propietarioId?pendientes=true` (avance por campaña; con `pendientes` solo metas por entregar, usado por Caja y Recibo), `GET|POST /redenciones` (entrega de premios; unicidad campaña+propietario+periodo). Permisos: `fidelizacion.gestionar` (campañas) y `fidelizacion.redimir` (entregar premios). El estado ACTIVA/PAUSADA/PROGRAMADA/FINALIZADA se deriva de `activo` y fechas; periodos en America/Bogota (`Backend/src/utils/fidelizacion.ts`). * `/api/dashboard` (permiso `dashboard.ver`, solo Administrador) — `GET /resumen?periodo=dia|semana|mes|anio|rango&desde=&hasta=` (KPIs, servicios vs. productos, métodos de pago, serie temporal por hora/día/mes según el periodo, top 5 de servicios y productos; horas y límites en America/Bogota; rango personalizado de hasta 5 años) y `GET /alertas-inventario` (sin stock, stock bajo, por vencer y vencidos; estado actual). En el Frontend, `/panel` redirige a `/panel/dashboard` si el usuario tiene `dashboard.ver` y a `/panel/inicio` si no.  ---  ## 5. Reglas Técnicas y de Seguridad 1. **ESM estricto:** Todos los `package.json` llevan `"type": "module"`. En `Backend` y `Frontend` se usan únicamente `import`/`export` (nunca `require` ni `module.exports`). 2. **Manejo centralizado de errores:** Todos los errores de negocio en `Backend/src/services` lanzan clases de `Backend/src/errors/` que son capturadas por `error.middleware.ts` para responder con JSON uniforme. 3. **Transacciones atómicas en ventas:** Toda venta que incluya productos se ejecuta dentro de `prisma.$transaction()` verificando `stock_actual >= cantidad` antes de descontar.
4. **Permisos en tiempo real:** `rbac.middleware.ts` consulta los permisos vigentes del `rol_id` del usuario autenticado (y valida `usuario.activo === true`), garantizando bloqueo inmediato si se revoca un permiso o se desactiva una cuenta.
5. **Protección del rol Administrador:** Los endpoints de `roles` y `usuarios` impiden eliminar/desactivar un rol con `es_sistema = true` o dejar el sistema sin al menos un usuario administrador activo.
6. **Archivos privados seguros:** `express.static` solo expone `Backend/uploads/publico`. Los consentimientos informados viven en `Backend/uploads/privado` y solo se entregan tras validar JWT y permiso de lectura de mascotas, validando tipo MIME (`PDF`, `JPG`, `PNG`) y tamaño máximo (5 MB) en `multer`. Las fotos de mascotas y visitas siguen el mismo mecanismo: solo `JPG`, `JPEG`, `PNG` o `WEBP` hasta 5 MB, firma binaria verificada, nombre generado en el servidor, borrado del archivo anterior al reemplazar o eliminar, y entrega con `Cache-Control: private, no-store` y `X-Content-Type-Options: nosniff`. El Frontend las pide como blob con la sesión (nunca una URL pública) y las reduce en el navegador a máx. 1600 px antes de subirlas. Nunca aparecen en `/api/publico`.

---

### Almacenamiento de archivos (local o Cloudinary)

Todo archivo subido pasa por `Backend/src/services/almacenamiento.service.ts`, después de validar extensión, MIME y firma binaria. Donde este documento dice `uploads/...`, aplica lo siguiente según el modo:

| | Local (sin variables; siempre en `NODE_ENV=test`) | Nube (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`) |
|---|---|---|
| Destino | `UPLOADS_DIR/{publico,privado}/<carpeta>` | `perruqueria/{publico,privado}/<carpeta>` |
| Valor en la BD | nombre del archivo | `secure_url` completa |
| Privados | fuera de `express.static` | `type: 'authenticated'`; se guarda la URL sin firma |

* Las tres variables se definen juntas o ninguna; si no, el servidor no arranca.
* Los PDF se suben como `resource_type: 'raw'` y las imágenes como `image`.
* `mapeos.ts` devuelve tal cual las referencias `http(s)://`; el Frontend (`urlArchivoPublico`) también.
* Los privados en la nube los descarga el servidor con una URL firmada que vence en 60 s y los reenvía tras validar JWT y permiso, con los mismos encabezados. La URL de Cloudinary no llega al navegador.
* Al reemplazar o eliminar se borra el archivo anterior. Un fallo del servicio responde `502 ALMACENAMIENTO_NO_DISPONIBLE`.
* Las referencias antiguas sin URL se siguen buscando en disco. No hay migración automática, y `seed-demo.ts` siempre escribe en disco.

## 6. Estrategia de SEO Técnico (Área Pública)
1. **Metadatos dinámicos por ruta:** Configurar `<title>`, `<meta name="description">`, `<link rel="canonical">` y etiquetas **Open Graph** (`og:title`, `og:description`, `og:image`) en cada vista pública (`/`, `/catalogo`, `/fidelizacion`).
2. **Datos estructurados JSON-LD (`Schema.org`):** Inyectar un bloque `<script type="application/ld+json">` de tipo `LocalBusiness` / `PetStore` en el área pública con nombre del negocio, dirección, ciudad, teléfono, horarios y catálogo de servicios (`hasOfferCatalog`), más `sameAs` con las redes sociales configuradas.
3. **Control de rastreo (`robots.txt` y `sitemap.xml`):**
   * `Frontend/public/robots.txt`: Permitir indexación de rutas públicas y bloquear explícitamente `/panel` y `/login` (`Disallow: /panel`, `Disallow: /login`).
   * Las rutas `/panel/*` y `/login` deben incluir `<meta name="robots" content="noindex, nofollow" />`.
   * Servir `sitemap.xml` con las URLs públicas activas para Google Search Console.
4. **HTML semántico y URLs limpias:** Usar etiquetas semánticas (`<header>`, `<main>`, `<section>`, `<article>`, `<footer>`), un único `<h1>` por vista enfocado en búsquedas locales (ej. peluquería canina/felina, baño y cuidado de mascotas en la ciudad), atributos `alt` descriptivos en todas las imágenes y URLs legibles en español.
5. **Rendimiento e imágenes:** Servir imágenes del catálogo optimizadas (formato `WebP` cuando sea posible) y con carga diferida (`loading="lazy"`).

---

## 7. Estrategia de Pruebas y Verificación
* **Herramientas:** `vitest` (compatible nativamente con ESM y TypeScript) + `supertest` en `Backend`.
* **Base de datos de pruebas:** Usar una base de datos MySQL separada (`DATABASE_URL` en `.env.test`) para no alterar datos de desarrollo.
* **Cobertura prioritaria (Backend):**
  * Autenticación (`login`, JWT, usuarios inactivos) y middleware RBAC (permisos dinámicos y protección del rol `Administrador`).
  * Transacciones de ventas y validación/descuento atómico de stock.
  * Motor de fidelización (cálculo de metas por `DIA`, `SEMANA`, `MES`, `ANIO`, `RANGO`, `HISTORICO` y bloqueo de doble redención).
  * Privacidad y `rate-limit` del endpoint público `/api/publico/fidelizacion/consultar`.
  * Equipo y agenda (`tests/trabajadores.test.ts`): contraseña cifrada, RBAC, privacidad del perfil público, días de atención, reparto de "cualquiera", días sin atención, confirmación, cierre del día y filtro "Mis citas".
  * Agendamiento público (`tests/citas.test.ts`): validaciones de fecha y hora límite, honeypot, rate limit, privacidad de la respuesta, permisos, transiciones y vínculo con la orden.
* **Integración Continua (CI — Fase final o al subir a GitHub):** Workflow básico de GitHub Actions que ejecute `typecheck` (`tsc --noEmit`) en `Backend` y `Frontend` y las pruebas de `vitest` en cada `push`.