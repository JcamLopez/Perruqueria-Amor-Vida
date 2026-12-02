# CLAUDE.md — Perruquería Amor y Vida

## 1. Contexto y Documentación del Proyecto
Este repositorio es un monorepo Full-Stack para **Perruquería Amor y Vida** (vitrina pública + consultor público de fidelización por documento + panel administrativo responsivo).

Antes de planificar o escribir código, consulta siempre las fuentes de verdad del proyecto:
* `PRD.md` — Requerimientos funcionales, perfiles, reglas de negocio y plan por fases.
* `ARQUITECTURA.md` — Stack, estructura de carpetas, endpoints y reglas técnicas.
* `BD.md` *(temporal)* — Modelo inicial de base de datos. **Regla:** Una vez creado y migrado `Backend/prisma/schema.prisma`, `BD.md` será eliminado y `schema.prisma` pasará a ser la única fuente de verdad del esquema de datos.

---

## 2. Forma de Trabajo Obligatoria (Control del Usuario)
1. **Plan primero, código después:** Antes de crear, modificar o eliminar cualquier archivo, presenta un plan breve indicando qué archivos vas a tocar y qué cambios harás. **No escribas código hasta recibir confirmación explícita.**
2. **Una fase / tarea a la vez:** No te adelantes a módulos de fases futuras ni agregues funcionalidades fuera del alcance pedido en el turno actual.
3. **Cambios limpios y verificables:** Al terminar cada tarea, indica exactamente qué comandos ejecutar para probarla y qué debe validar el usuario en pantalla o en la API.
4. **No improvisar dependencias:** No instales librerías nuevas sin justificarlo y pedir aprobación antes.

---

## 3. Reglas Técnicas Estrictas (No Negociables)
* **100% ES Modules (`"type": "module"`):** Queda estrictamente prohibido usar `require()`, `module.exports` o sintaxis CommonJS en cualquier archivo del monorepo (incluidos archivos de configuración y seeds). Usar únicamente `import` / `export`.
* **TypeScript estricto:** Nada de `any` implícito ni desactivar chequeos de tipos para silenciar errores.
* **Versión de Prisma fija:** Usar `"prisma": "^6.19.3"` y `"@prisma/client": "^6.19.3"` con proveedor **MySQL**. No actualizar ni degradar a otra versión mayor.
* **Respetar la estructura exacta de carpetas:**
  * `Backend/src/`: `config/`, `controllers/`, `errors/`, `middlewares/`, `routes/`, `schemas/`, `services/`, `types/`, `utils/`, `app.ts`, `server.ts`.
  * `Frontend/src/`: `components/`, `config/`, `context/`, `features/`, `hooks/`, `layouts/`, `pages/`, `routes/`, `schemas/`, `services/`, `types/`, `utils/`, `App.tsx`, `index.css`, `main.tsx`.
  * No renombrar `Backend` ni `Frontend`, ni inventar carpetas raíz paralelas sin autorización.
* **Estilos en Frontend:** Usar Tailwind CSS junto con el helper `cn()` (`clsx` + `tailwind-merge`) ubicado en `Frontend/src/utils/`. Diseño **100% Mobile-First** (totalmente usable en teléfonos móviles).
* **Validación con Zod:** Validar todas las entradas de la API (`body`, `params`, `query`) desde `Backend/src/schemas/` y todos los formularios desde `Frontend/src/schemas/`.

---

## 4. Reglas de Arquitectura, Seguridad y Negocio
* **Idioma:** Toda la interfaz de usuario, mensajes de error, validaciones de Zod y etiquetas visibles deben estar en **español**.
* **Manejo de errores en Backend:** Los servicios lanzan clases de error personalizadas desde `Backend/src/errors/` y el `error.middleware.ts` centraliza la respuesta JSON. Los controladores no deben contener lógica de negocio ni consultas directas a Prisma.
* **Sin `try/catch` en controladores ni servicios:** Aprovechar el manejo nativo de errores `async` de Express 5. Queda prohibido envolver controladores o servicios en bloques `try/catch`; los servicios solo lanzan errores personalizados de `Backend/src/errors/` y todo (incluidos errores de Zod y códigos de Prisma como `P2002` o `P2025`) se captura y formatea únicamente en `error.middleware.ts`.
* **Seguridad dinámica (RBAC):**
  * Contraseñas encriptadas con `bcrypt` y sesiones con `jsonwebtoken` (JWT).
  * Roles y permisos son 100% dinámicos (CRUD en BD). Nunca quemar nombres de roles en el código para bloquear pantallas o endpoints; validar siempre por **clave de permiso** (`rbac.middleware.ts` en Backend y `ProtectedRoute` / `usePermiso` en Frontend).
  * Proteger el rol del sistema (`es_sistema = true`) y garantizar que siempre exista al menos un usuario administrador activo.
* **Transacciones atómicas:** Toda venta con productos debe ejecutarse dentro de `prisma.$transaction()`, verificando `stock_actual >= cantidad` antes de descontar inventario.
* **Integridad histórica:** Nunca eliminar físicamente registros con historial (usuarios, propietarios, mascotas, servicios, productos); usar borrado lógico (`activo = false`) y congelar precios/descripciones en `venta_detalles`.
* **Cálculos en servidor:** Totales, descuentos, promociones y progreso de campañas de fidelización se calculan exclusivamente en el Backend.
* **Archivos privados seguros:** `express.static` solo puede exponer `Backend/uploads/publico`. Los consentimientos informados (`Backend/uploads/privado/consentimientos`) se sirven únicamente mediante endpoint autenticado con validación de permiso, tipo MIME (`PDF`, `JPG`, `PNG`) y tamaño máximo (5 MB).
* **Privacidad en consulta pública por documento:** El endpoint público de fidelización debe tener `express-rate-limit` y devolver **únicamente** el primer nombre del cliente y su avance/faltante en campañas activas. Jamás exponer teléfono, correo, dirección, mascotas ni historial de facturas.

* **SEO obligatorio en Área Pública:** Todas las vistas públicas deben incluir metadatos dinámicos (`title`, `description`, Open Graph), HTML semántico (un solo `<h1>` por vista), atributos `alt` descriptivos en imágenes y datos estructurados JSON-LD (`LocalBusiness` / `PetStore`). Las rutas `/panel/*` y `/login` deben llevar `noindex, nofollow` y bloquearse en `robots.txt`.
---

## 5. Convenciones de Código
* **Nombres de archivos:** Consistentes en cada capa (ej.: `mascotas.routes.ts`, `mascotas.controller.ts`, `mascotas.service.ts`, `mascotas.schema.ts`).
* **Autonomía total:** Ninguna categoría, servicio, paquete, precio, promoción, campaña de fidelización ni rol debe quedar fijo en el frontend; todo debe consumirse desde la API y gestionarse mediante CRUD.
* **Moneda:** Formatear valores monetarios en pesos colombianos (`COP`) desde `Frontend/src/utils/`.

* **Pruebas obligatorias por fase:** Toda lógica crítica de negocio en `Backend/src/services/` (RBAC, ventas/stock, fidelización y privacidad pública) debe incluir pruebas con `vitest` (y `supertest` para endpoints clave). Antes de dar por terminada cualquier fase, verifica que `npm run typecheck` y `npm test` pasen sin errores.

---

## 6. Identidad Visual del Panel ("Boutique Limpia y Cálida")
* **Tokens (definidos en `Frontend/src/index.css` vía `@theme`):** marca `#5B1F82` (hover `#461666`), acento `#E9468A`, rosado suave `#FDF2F8`, fondo `#FAF8FC`, superficie `#FFFFFF`, borde `#EAE4F2`, texto `#1E1826`. Nunca usar hex sueltos en componentes.
* **Rojo `#DC2626` exclusivo** para errores y alertas críticas (ej. insignia "¿Es bravo?"). Nunca usar el fucsia para errores.
* **Contraste:** el fucsia es decorativo (puntos, anillo de foco, detalles); no se usa para texto pequeño ni como fondo de botones con texto blanco. Acciones primarias y enlaces en morado.
* **Tipografía:** Plus Jakarta Sans (títulos/marca), Inter con `tabular-nums` (texto, formularios, tablas, montos COP). Texto en tipo oración, sin etiquetas en mayúsculas.
* **Superficies:** ≥85% del área en tonos claros; el logo siempre sobre superficie blanca.
* **Firma visual:** la "costura punteada" y el corazón del logo son el único elemento decorativo; no añadir degradados ni ilustraciones genéricas.
* **Componentes:** reutilizar `Frontend/src/components/ui/` (Button, Input, Select, Checkbox, Modal, ConfirmDialog, Badge, Card, Table responsiva, Alert, Toast, Spinner) antes de crear nuevos.
* **Mobile-first:** tablas se convierten en tarjetas bajo 768 px; modales a pantalla completa en móvil; sidebar → drawer bajo 1024 px.
