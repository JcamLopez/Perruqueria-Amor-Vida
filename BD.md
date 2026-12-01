# BD — Modelo de Base de Datos (Perruquería Amor y Vida)
**Motor y ORM:** MySQL 8+ con `"prisma": "^6.19.3"`  
**Nota:** Archivo temporal de referencia inicial. Una vez creado y migrado `Backend/prisma/schema.prisma`, este archivo se eliminará y `schema.prisma` quedará como la única fuente de verdad.

**Convenciones generales:**
* Llaves primarias enteras autoincrementales (`Int @id @default(autoincrement())`) para óptimo rendimiento en MySQL y numeración legible de órdenes/recibos.
* Valores monetarios en `Decimal(12,2)`.
* Borrado lógico (`activo = false`) en entidades con historial.

---

## 1. Seguridad Dinámica (Usuarios, Roles y Permisos)

* **`roles`**
  * `id` (INT, PK, AI)
  * `nombre` (VARCHAR(80), UNIQUE, NOT NULL) — *Semillas: `Administrador`, `Recepcionista / Peluquero`*
  * `descripcion` (VARCHAR(255), NULL)
  * `es_sistema` (BOOLEAN, DEFAULT `false`) — *`true` para `Administrador`: impide borrarlo o quitarle todos los permisos*
  * `activo` (BOOLEAN, DEFAULT `true`)
  * `creado_en`, `actualizado_en` (DATETIME)

* **`permisos`**
  * `id` (INT, PK, AI)
  * `clave` (VARCHAR(80), UNIQUE, NOT NULL) — *Ej.: `usuarios.gestionar`, `roles.gestionar`, `configuracion.gestionar`, `dashboard.ver`, `mascotas.gestionar`, `ordenes.gestionar`, `productos.ver`, `productos.gestionar`, `ventas.registrar`, `fidelizacion.gestionar`, `fidelizacion.redimir`, etc.*
  * `modulo` (VARCHAR(60), NOT NULL) — *Para agrupar casillas en el formulario de roles*
  * `descripcion` (VARCHAR(255), NOT NULL)

* **`rol_permisos`** *(Relación N:M)*
  * `rol_id` (INT, FK -> `roles.id`, ON DELETE CASCADE)
  * `permiso_id` (INT, FK -> `permisos.id`, ON DELETE CASCADE)
  * PK compuesta `(rol_id, permiso_id)`

* **`usuarios`**
  * `id` (INT, PK, AI)
  * `nombre_completo` (VARCHAR(120), NOT NULL)
  * `correo` (VARCHAR(120), UNIQUE, NOT NULL)
  * `password_hash` (VARCHAR(255), NOT NULL) — *Encriptado con `bcrypt`*
  * `rol_id` (INT, FK -> `roles.id`, NOT NULL)
  * `activo` (BOOLEAN, DEFAULT `true`)
  * `creado_en`, `actualizado_en` (DATETIME)

---

## 2. Propietarios y Mascotas

* **`propietarios`**
  * `id` (INT, PK, AI)
  * `documento` (VARCHAR(40), UNIQUE, NOT NULL) — *Clave principal para seguimiento y fidelización*
  * `nombre_completo` (VARCHAR(120), NOT NULL)
  * `telefono` (VARCHAR(30), NOT NULL)
  * `correo` (VARCHAR(120), NULL)
  * `direccion` (VARCHAR(200), NULL)
  * `activo` (BOOLEAN, DEFAULT `true`)
  * `creado_en`, `actualizado_en` (DATETIME)

* **`mascotas`**
  * `id` (INT, PK, AI)
  * `propietario_id` (INT, FK -> `propietarios.id`, NOT NULL)
  * `nombre` (VARCHAR(80), NOT NULL)
  * `especie` (ENUM: `'PERRO' | 'GATO'`, NOT NULL)
  * `raza` (VARCHAR(80), NULL)
  * `fecha_nacimiento` (DATE, NULL)
  * `edad_manual` (VARCHAR(50), NULL)
  * `temperamento` (ENUM: `'DOCIL' | 'NERVIOSO' | 'BRAVO'`, DEFAULT `'DOCIL'`)
  * `es_bravo` (BOOLEAN, DEFAULT `false`)
  * `descripcion` (TEXT, NULL)
  * `consentimiento_ruta` (VARCHAR(255), NULL) — *Ruta interna en `Backend/uploads/privado/consentimientos/`*
  * `consentimiento_fecha` (DATETIME, NULL)
  * `activo` (BOOLEAN, DEFAULT `true`)
  * `creado_en`, `actualizado_en` (DATETIME)

---

## 3. Servicios, Paquetes y Promociones (CRUD Dinámico)

* **`servicios`**
  * `id` (INT, PK, AI)
  * `nombre` (VARCHAR(100), NOT NULL) — *Semillas: Baño, Peluquería, Corte de uñas, Limpieza de oídos, Tintura / Colorimetría*
  * `descripcion` (TEXT, NULL)
  * `precio` (DECIMAL(12,2), NOT NULL)
  * `imagen_url` (VARCHAR(255), NULL)
  * `visible_publico` (BOOLEAN, DEFAULT `true`)
  * `activo` (BOOLEAN, DEFAULT `true`)

* **`paquetes`**
  * `id` (INT, PK, AI)
  * `nombre` (VARCHAR(100), NOT NULL) — *Ej.: Todo el paquete*
  * `descripcion` (TEXT, NULL)
  * `precio` (DECIMAL(12,2), NOT NULL)
  * `imagen_url` (VARCHAR(255), NULL)
  * `visible_publico` (BOOLEAN, DEFAULT `true`)
  * `activo` (BOOLEAN, DEFAULT `true`)

* **`paquete_servicios`** *(Relación N:M)*
  * `paquete_id` (INT, FK -> `paquetes.id`, ON DELETE CASCADE)
  * `servicio_id` (INT, FK -> `servicios.id`)
  * PK compuesta `(paquete_id, servicio_id)`

* **`promociones`**
  * `id` (INT, PK, AI)
  * `nombre` (VARCHAR(120), NOT NULL)
  * `descripcion` (TEXT, NULL)
  * `tipo_descuento` (ENUM: `'PORCENTAJE' | 'PRECIO_FIJO' | 'DOS_POR_UNO'`, NOT NULL)
  * `valor` (DECIMAL(12,2), NOT NULL)
  * `aplica_a` (ENUM: `'SERVICIO' | 'PAQUETE' | 'PRODUCTO' | 'GENERAL'`, NOT NULL)
  * `referencia_id` (INT, NULL)
  * `fecha_inicio` (DATETIME, NULL)
  * `fecha_fin` (DATETIME, NULL)
  * `visible_publico` (BOOLEAN, DEFAULT `true`)
  * `activo` (BOOLEAN, DEFAULT `true`)

---

## 4. Inventario y Productos (CRUD Dinámico)

* **`categorias_productos`**
  * `id` (INT, PK, AI)
  * `nombre` (VARCHAR(80), UNIQUE, NOT NULL) — *Semillas: Desparasitantes, Vitaminas, Juguetes, Shampoo, Toallas, Platos, Collares*
  * `activo` (BOOLEAN, DEFAULT `true`)

* **`productos`**
  * `id` (INT, PK, AI)
  * `categoria_id` (INT, FK -> `categorias_productos.id`, NOT NULL)
  * `nombre` (VARCHAR(120), NOT NULL)
  * `descripcion` (TEXT, NULL)
  * `precio_venta` (DECIMAL(12,2), NOT NULL)
  * `stock_actual` (INT, DEFAULT `0`)
  * `stock_minimo` (INT, DEFAULT `5`)
  * `fecha_vencimiento` (DATE, NULL)
  * `imagen_url` (VARCHAR(255), NULL)
  * `visible_publico` (BOOLEAN, DEFAULT `true`)
  * `activo` (BOOLEAN, DEFAULT `true`)

---

## 5. Órdenes de Servicio y Ventas Unificadas

* **`ordenes_servicio`**
  * `id` (INT, PK, AI)
  * `mascota_id` (INT, FK -> `mascotas.id`, NOT NULL)
  * `usuario_id` (INT, FK -> `usuarios.id`, NOT NULL)
  * `fecha_atencion` (DATETIME, DEFAULT `now()`)
  * `estado` (ENUM: `'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO' | 'CANCELADO'`, DEFAULT `'PENDIENTE'`)
  * `observaciones` (TEXT, NULL)
  * `venta_id` (INT, FK -> `ventas.id`, NULL) — *Se vincula cuando se cobra*

* **`orden_detalles`** *(Servicios o paquetes solicitados en la visita)*
  * `id` (INT, PK, AI)
  * `orden_id` (INT, FK -> `ordenes_servicio.id`, ON DELETE CASCADE)
  * `tipo_item` (ENUM: `'SERVICIO' | 'PAQUETE'`, NOT NULL)
  * `referencia_id` (INT, NOT NULL)
  * `descripcion` (VARCHAR(150), NOT NULL)
  * `precio_aplicado` (DECIMAL(12,2), NOT NULL)

* **`ventas`** *(Registro financiero maestro)*
  * `id` (INT, PK, AI)
  * `propietario_id` (INT, FK -> `propietarios.id`, NULL) — *`NULL` = "Cliente mostrador"*
  * `usuario_id` (INT, FK -> `usuarios.id`, NOT NULL)
  * `fecha_venta` (DATETIME, DEFAULT `now()`)
  * `subtotal` (DECIMAL(12,2), NOT NULL)
  * `descuento_total` (DECIMAL(12,2), DEFAULT `0`)
  * `total` (DECIMAL(12,2), NOT NULL)
  * `metodo_pago` (ENUM: `'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO'`, NOT NULL)
  * `notas` (TEXT, NULL)

* **`venta_detalles`** *(Congela precios y descripciones históricas)*
  * `id` (INT, PK, AI)
  * `venta_id` (INT, FK -> `ventas.id`, ON DELETE CASCADE)
  * `tipo_item` (ENUM: `'SERVICIO' | 'PAQUETE' | 'PRODUCTO'`, NOT NULL)
  * `referencia_id` (INT, NOT NULL)
  * `mascota_id` (INT, FK -> `mascotas.id`, NULL)
  * `descripcion_historica` (VARCHAR(150), NOT NULL)
  * `cantidad` (INT, NOT NULL)
  * `precio_unitario` (DECIMAL(12,2), NOT NULL)
  * `descuento_aplicado` (DECIMAL(12,2), DEFAULT `0`)
  * `subtotal` (DECIMAL(12,2), NOT NULL)

---

## 6. Motor Dinámico de Fidelización

* **`campanas_fidelizacion`**
  * `id` (INT, PK, AI)
  * `titulo` (VARCHAR(150), NOT NULL)
  * `descripcion` (TEXT, NOT NULL)
  * `tipo_meta` (ENUM: `'MONTO' | 'CANTIDAD_COMPRAS'`, NOT NULL)
  * `valor_meta` (DECIMAL(12,2), NOT NULL)
  * `periodicidad` (ENUM: `'DIA' | 'SEMANA' | 'MES' | 'ANIO' | 'RANGO' | 'HISTORICO'`, NOT NULL)
  * `fecha_inicio` (DATE, NULL)
  * `fecha_fin` (DATE, NULL)
  * `alcance` (ENUM: `'TODO' | 'SERVICIOS' | 'PRODUCTOS'`, DEFAULT `'TODO'`)
  * `recompensa_descripcion` (VARCHAR(255), NOT NULL)
  * `visible_publico` (BOOLEAN, DEFAULT `true`)
  * `activo` (BOOLEAN, DEFAULT `true`)
  * `creado_en` (DATETIME, DEFAULT `now()`)

* **`redenciones_fidelizacion`**
  * `id` (INT, PK, AI)
  * `campana_id` (INT, FK -> `campanas_fidelizacion.id`, NOT NULL)
  * `propietario_id` (INT, FK -> `propietarios.id`, NOT NULL)
  * `periodo_clave` (VARCHAR(40), NOT NULL) — *Ej.: `'2026-12-01'`, `'2026-W49'`, `'2026-12'`, `'2026'`, `'RANGO'`, `'CICLO-1'`*
  * `entregado_por_id` (INT, FK -> `usuarios.id`, NOT NULL)
  * `fecha_redencion` (DATETIME, DEFAULT `now()`)
  * UNIQUE `(campana_id, propietario_id, periodo_clave)`

---

## 7. Configuración Pública del Negocio (Vitrina y SEO Local)

* **`configuracion_negocio`** *(Registro único administrable)*
  * `id` (INT, PK, AI)
  * `nombre_comercial` (VARCHAR(120), NOT NULL) — *Semilla: `Perruquería Amor y Vida`*
  * `descripcion_seo` (TEXT, NULL)
  * `direccion` (VARCHAR(200), NULL)
  * `ciudad` (VARCHAR(100), NULL)
  * `barrio` (VARCHAR(100), NULL)
  * `telefono` (VARCHAR(30), NULL)
  * `whatsapp` (VARCHAR(30), NULL)
  * `horarios` (VARCHAR(255), NULL)
  * `url_google_maps` (VARCHAR(255), NULL)
  * `actualizado_en` (DATETIME)