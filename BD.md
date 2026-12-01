3. Modelo de Base de Datos (MySQL + Prisma ^6.19.3)
Se utilizan llaves primarias enteras autoincrementales (Int @id @default(autoincrement())) para óptimo rendimiento en MySQL y numeración legible de órdenes/recibos, y Decimal(12,2) para todos los valores monetarios.

3.1. Seguridad Dinámica (Usuarios, Roles y Permisos)
roles

id (INT, PK, AI)

nombre (VARCHAR(80), UNIQUE, NOT NULL) — Semillas: Administrador, Recepcionista / Peluquero

descripcion (VARCHAR(255), NULL)

es_sistema (BOOLEAN, DEFAULT false) — true para Administrador: impide borrarlo o quitarle todos los permisos

activo (BOOLEAN, DEFAULT true)

creado_en, actualizado_en (DATETIME)

permisos

id (INT, PK, AI)

clave (VARCHAR(80), UNIQUE, NOT NULL) — Ej.: usuarios.gestionar, roles.gestionar, dashboard.ver, mascotas.gestionar, ordenes.gestionar, productos.ver, productos.gestionar, ventas.registrar, fidelizacion.gestionar, fidelizacion.redimir, etc.

modulo (VARCHAR(60), NOT NULL) — Para agrupar casillas en el formulario de roles

descripcion (VARCHAR(255), NOT NULL)

rol_permisos (Relación N:M)

rol_id (INT, FK -> roles.id, ON DELETE CASCADE)

permiso_id (INT, FK -> permisos.id, ON DELETE CASCADE)

PK compuesta (rol_id, permiso_id)

usuarios

id (INT, PK, AI)

nombre_completo (VARCHAR(120), NOT NULL)

correo (VARCHAR(120), UNIQUE, NOT NULL)

password_hash (VARCHAR(255), NOT NULL) — Encriptado con bcrypt

rol_id (INT, FK -> roles.id, NOT NULL)

activo (BOOLEAN, DEFAULT true)

creado_en, actualizado_en (DATETIME)

3.2. Propietarios y Mascotas
propietarios

id (INT, PK, AI)

documento (VARCHAR(40), UNIQUE, NOT NULL) — Clave principal para seguimiento y fidelización

nombre_completo (VARCHAR(120), NOT NULL)

telefono (VARCHAR(30), NOT NULL)

correo (VARCHAR(120), NULL)

direccion (VARCHAR(200), NULL)

activo (BOOLEAN, DEFAULT true)

creado_en, actualizado_en (DATETIME)

mascotas

id (INT, PK, AI)

propietario_id (INT, FK -> propietarios.id, NOT NULL)

nombre (VARCHAR(80), NOT NULL)

especie (ENUM: 'PERRO' | 'GATO', NOT NULL)

raza (VARCHAR(80), NULL)

fecha_nacimiento (DATE, NULL)

edad_manual (VARCHAR(50), NULL)

temperamento (ENUM: 'DOCIL' | 'NERVIOSO' | 'BRAVO', DEFAULT 'DOCIL')

es_bravo (BOOLEAN, DEFAULT false)

descripcion (TEXT, NULL)

consentimiento_ruta (VARCHAR(255), NULL) — Ruta interna en Backend/uploads/privado/consentimientos/

consentimiento_fecha (DATETIME, NULL)

activo (BOOLEAN, DEFAULT true)

creado_en, actualizado_en (DATETIME)

3.3. Servicios, Paquetes y Promociones (CRUD Dinámico)
servicios

id (INT, PK, AI)

nombre (VARCHAR(100), NOT NULL) — Semillas: Baño, Peluquería, Corte de uñas, Limpieza de oídos, Tintura / Colorimetría

descripcion (TEXT, NULL)

precio (DECIMAL(12,2), NOT NULL)

imagen_url (VARCHAR(255), NULL)

visible_publico (BOOLEAN, DEFAULT true)

activo (BOOLEAN, DEFAULT true)

paquetes

id (INT, PK, AI)

nombre (VARCHAR(100), NOT NULL) — Ej.: Todo el paquete

descripcion (TEXT, NULL)

precio (DECIMAL(12,2), NOT NULL)

imagen_url (VARCHAR(255), NULL)

visible_publico (BOOLEAN, DEFAULT true)

activo (BOOLEAN, DEFAULT true)

paquete_servicios (Relación N:M)

paquete_id (INT, FK -> paquetes.id, ON DELETE CASCADE)

servicio_id (INT, FK -> servicios.id)

PK compuesta (paquete_id, servicio_id)

promociones

id (INT, PK, AI)

nombre (VARCHAR(120), NOT NULL)

descripcion (TEXT, NULL)

tipo_descuento (ENUM: 'PORCENTAJE' | 'PRECIO_FIJO' | 'DOS_POR_UNO', NOT NULL)

valor (DECIMAL(12,2), NOT NULL)

aplica_a (ENUM: 'SERVICIO' | 'PAQUETE' | 'PRODUCTO' | 'GENERAL', NOT NULL)

referencia_id (INT, NULL)

fecha_inicio (DATETIME, NULL)

fecha_fin (DATETIME, NULL)

visible_publico (BOOLEAN, DEFAULT true)

activo (BOOLEAN, DEFAULT true)

3.4. Inventario y Productos (CRUD Dinámico)
categorias_productos

id (INT, PK, AI)

nombre (VARCHAR(80), UNIQUE, NOT NULL) — Semillas: Desparasitantes, Vitaminas, Juguetes, Shampoo, Toallas, Platos, Collares

activo (BOOLEAN, DEFAULT true)

productos

id (INT, PK, AI)

categoria_id (INT, FK -> categorias_productos.id, NOT NULL)

nombre (VARCHAR(120), NOT NULL)

descripcion (TEXT, NULL)

precio_venta (DECIMAL(12,2), NOT NULL)

stock_actual (INT, DEFAULT 0)

stock_minimo (INT, DEFAULT 5)

fecha_vencimiento (DATE, NULL)

imagen_url (VARCHAR(255), NULL)

visible_publico (BOOLEAN, DEFAULT true)

activo (BOOLEAN, DEFAULT true)

3.5. Órdenes de Servicio y Ventas Unificadas
ordenes_servicio

id (INT, PK, AI)

mascota_id (INT, FK -> mascotas.id, NOT NULL)

usuario_id (INT, FK -> usuarios.id, NOT NULL)

fecha_atencion (DATETIME, DEFAULT now())

estado (ENUM: 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO' | 'CANCELADO', DEFAULT 'PENDIENTE')

observaciones (TEXT, NULL)

venta_id (INT, FK -> ventas.id, NULL) — Se vincula cuando se cobra

orden_detalles (Servicios o paquetes solicitados en la visita)

id (INT, PK, AI)

orden_id (INT, FK -> ordenes_servicio.id, ON DELETE CASCADE)

tipo_item (ENUM: 'SERVICIO' | 'PAQUETE', NOT NULL)

referencia_id (INT, NOT NULL)

descripcion (VARCHAR(150), NOT NULL)

precio_aplicado (DECIMAL(12,2), NOT NULL)

ventas (Registro financiero maestro)

id (INT, PK, AI)

propietario_id (INT, FK -> propietarios.id, NULL) — NULL = "Cliente mostrador"

usuario_id (INT, FK -> usuarios.id, NOT NULL)

fecha_venta (DATETIME, DEFAULT now())

subtotal (DECIMAL(12,2), NOT NULL)

descuento_total (DECIMAL(12,2), DEFAULT 0)

total (DECIMAL(12,2), NOT NULL)

metodo_pago (ENUM: 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO', NOT NULL)

notas (TEXT, NULL)

venta_detalles (Congela precios y descripciones históricas)

id (INT, PK, AI)

venta_id (INT, FK -> ventas.id, ON DELETE CASCADE)

tipo_item (ENUM: 'SERVICIO' | 'PAQUETE' | 'PRODUCTO', NOT NULL)

referencia_id (INT, NOT NULL)

mascota_id (INT, FK -> mascotas.id, NULL)

descripcion_historica (VARCHAR(150), NOT NULL)

cantidad (INT, NOT NULL)

precio_unitario (DECIMAL(12,2), NOT NULL)

descuento_aplicado (DECIMAL(12,2), DEFAULT 0)

subtotal (DECIMAL(12,2), NOT NULL)

3.6. Motor Dinámico de Fidelización
campanas_fidelizacion

id (INT, PK, AI)

titulo (VARCHAR(150), NOT NULL)

descripcion (TEXT, NOT NULL)

tipo_meta (ENUM: 'MONTO' | 'CANTIDAD_COMPRAS', NOT NULL)

valor_meta (DECIMAL(12,2), NOT NULL)

periodicidad (ENUM: 'DIA' | 'SEMANA' | 'MES' | 'ANIO' | 'RANGO' | 'HISTORICO', NOT NULL)

fecha_inicio (DATE, NULL)

fecha_fin (DATE, NULL)

alcance (ENUM: 'TODO' | 'SERVICIOS' | 'PRODUCTOS', DEFAULT 'TODO')

recompensa_descripcion (VARCHAR(255), NOT NULL)

visible_publico (BOOLEAN, DEFAULT true)

activo (BOOLEAN, DEFAULT true)

creado_en (DATETIME, DEFAULT now())

redenciones_fidelizacion

id (INT, PK, AI)

campana_id (INT, FK -> campanas_fidelizacion.id, NOT NULL)

propietario_id (INT, FK -> propietarios.id, NOT NULL)

periodo_clave (VARCHAR(40), NOT NULL) — Ej.: '2026-12-01', '2026-W49', '2026-12', '2026', 'RANGO', 'CICLO-1'

entregado_por_id (INT, FK -> usuarios.id, NOT NULL)

fecha_redencion (DATETIME, DEFAULT now())

UNIQUE (campana_id, propietario_id, periodo_clave)

4. Contrato de API REST (Endpoints Principales)
Públicos (sin JWT):

GET /api/publico/catalogo — Servicios, paquetes, promociones vigentes, campañas y productos con visible_publico = true y activo = true.

POST /api/publico/fidelizacion/consultar — Recibe { documento }, aplica rate-limit, retorna únicamente primer nombre y avance/faltante en campañas activas.

Autenticación:

POST /api/auth/login — Valida credenciales (bcrypt), emite JWT (jsonwebtoken) y retorna perfil + lista de permisos del rol.

GET /api/auth/me — Verifica sesión actual y devuelve permisos actualizados.

Privados (requieren JWT + requerirPermiso(...)):

/api/roles y /api/permisos — CRUD dinámico de roles y catálogo de permisos.

/api/usuarios — CRUD de usuarios, cambio de rol, activación/desactivación y reseteo de contraseña.

/api/propietarios — CRUD de clientes por documento e historial de compras/servicios.

/api/mascotas — CRUD de mascotas + POST /api/mascotas/:id/consentimiento y GET /api/mascotas/:id/consentimiento (descarga autenticada).

/api/servicios, /api/paquetes, /api/promociones — CRUD independiente.

/api/ordenes — CRUD de órdenes de servicio, cambio de estado y enlace a caja.

/api/categorias, /api/productos — CRUD independiente y consulta de precios/stock.

/api/ventas — Registro atómico (prisma.$transaction) de cobros unificados, descuento de stock y detección automática de metas de fidelización alcanzadas.

/api/fidelizacion — CRUD de campañas dinámicas + POST /api/fidelizacion/:id/redimir.

/api/dashboard — Métricas y series temporales filtrables por dia | semana | mes | anio | rango.

5. Reglas Técnicas y de Seguridad
ESM estricto: Todos los package.json llevan "type": "module". En Backend y Frontend se usan únicamente import/export (nunca require ni module.exports).

Manejo centralizado de errores: Todos los errores de negocio en Backend/src/services lanzan clases de Backend/src/errors/ que son capturadas por error.middleware.ts para responder con JSON uniforme.

Transacciones atómicas en ventas: Toda venta que incluya productos se ejecuta dentro de prisma.$transaction() verificando stock_actual >= cantidad antes de descontar.

Permisos en tiempo real: rbac.middleware.ts consulta los permisos vigentes del rol_id del usuario autenticado (y valida usuario.activo === true), garantizando bloqueo inmediato si se revoca un permiso o se desactiva una cuenta.

Protección del rol Administrador: Los endpoints de roles y usuarios impiden eliminar/desactivar un rol con es_sistema = true o dejar el sistema sin al menos un usuario administrador activo.

Archivos privados seguros: express.static solo expone Backend/uploads/publico. Los consentimientos informados viven en Backend/uploads/privado y solo se entregan tras validar JWT y permiso de lectura de mascotas, validando tipo MIME (PDF, JPG, PNG) y tamaño máximo (5 MB) en multer.