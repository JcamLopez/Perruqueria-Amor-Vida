# PRD — Perruquería Amor y Vida
**Versión:** 1.1  
**Nombre del sistema:** Perruquería Amor y Vida  
**Tipo de sistema:** Plataforma web integral (catálogo público + consultor de fidelización + panel administrativo) para la gestión de estética/peluquería de mascotas y venta de productos.  
**Idioma de la interfaz:** Español  

---

## 1. Resumen del producto
**Perruquería Amor y Vida** es una plataforma web diseñada para centralizar la operación interna y la vitrina digital del negocio. Permite llevar el control completo de las mascotas (perros y gatos), sus propietarios, los servicios prestados, el inventario de productos y el **control detallado de todas las ventas** (qué servicio o producto se realizó/vendió, a qué cliente, cuánto costó, en qué fecha y bajo qué promoción o paquete).

El sistema cuenta con un **Dashboard analítico** para monitorear el desempeño económico y las ventas filtradas por **día, semana, mes y año**, un **motor dinámico de campañas de fidelización** completamente configurable, un **módulo dinámico de seguridad (usuarios, roles y permisos)**, y una **página pública** donde los clientes pueden consultar servicios, paquetes, promociones, productos con sus precios y **verificar con su número de documento cuánto les falta para alcanzar las metas de premios vigentes**.

### Perfiles y Permisos (Roles iniciales sugeridos)
Los roles del sistema son **100% dinámicos** y configurables por el Administrador. De fábrica, el sistema incluye dos roles base precargados y el acceso público:

* **Administrador (Rol base protegido — Control total):**
  * Tiene acceso absoluto a todas las funciones de los demás perfiles.
  * Accede al Dashboard financiero, estadísticas de ventas (día, semana, mes y año) y control económico general.
  * Realiza **CRUD completo e independiente** sobre toda la configuración del sistema: **usuarios, roles y permisos**, categorías, servicios, precios, paquetes personalizados, promociones, campañas dinámicas de fidelización y productos.
* **Recepcionista / Peluquero (Rol base editable):**
  * Registra y gestiona clientes (propietarios) y mascotas, verifica alertas de comportamiento y sube/consulta consentimientos informados.
  * Registra órdenes de servicio, procesa ventas de productos y entrega/registra premios de fidelización alcanzados.
  * Puede **consultar el catálogo de productos y sus precios actualizados** (sin permiso para alterar costos, configuraciones globales ni ver reportes financieros gerenciales).
* **Visitante / Cliente (Público sin registro):**
  * Visualiza la página pública con servicios, paquetes, promociones, campañas de fidelización vigentes y productos visibles con sus precios.
  * Consulta su avance en las metas de fidelización ingresando su número de documento.

---

## 2. Requerimientos Funcionales

### Módulo 1: Gestión de Propietarios y Mascotas
* **RF-01 — Registro de propietarios por documento:** Permitir crear, editar, buscar y listar clientes usando su **número de documento de identidad** (campo único clave para seguimiento y fidelización), junto con nombre completo, teléfono, correo (opcional) y dirección (opcional). Un propietario puede tener una o varias mascotas asociadas.
* **RF-02 — Registro de mascotas:** Permitir crear, editar, buscar y consultar la ficha de cada mascota:
  * Nombre del animal (obligatorio).
  * Propietario asociado (obligatorio).
  * Especie: `Perro` o `Gato` (obligatorio).
  * Raza (opcional).
  * Edad (calculada desde fecha de nacimiento real/aproximada o ingresada manualmente).
  * Comportamiento (`¿Se comporta / es bravo?`): nivel de temperamento (`Dócil`, `Nervioso`, `Bravo / Agresivo`) e indicador booleano `es_bravo`.
  * Descripción: señas particulares, alergias, cuidados especiales o notas de manejo.
* **RF-03 — Alerta visual de comportamiento:** Si la mascota está marcada como `Bravo / Agresivo` (`es_bravo = true`), mostrar una insignia roja destacada en su ficha y en cada orden de servicio activa.
* **RF-04 — Consentimiento informado:** Subir, visualizar, descargar y reemplazar el archivo digital por mascota (`PDF`, `JPG`, `JPEG`, `PNG`, máx. 5 MB), registrando la fecha de carga.

### Módulo 2: Servicios, Paquetes y Promociones (CRUD independiente)
* **RF-05 — Catálogo dinámico de servicios:** CRUD completo de servicios (nombre, descripción, precio, imagen opcional, estado activo y visibilidad en página pública). Precargar inicialmente:
  1. Baño
  2. Peluquería
  3. Corte de uñas
  4. Limpieza de oídos
  5. Tintura / Colorimetría (tinte pet-safe)
* **RF-06 — Constructor de paquetes propios:** Permitir al administrador crear, editar y desactivar **paquetes personalizados** combinando varios servicios con un precio especial (por ejemplo, *"Todo el paquete"* o paquetes temáticos), definiendo si se muestran en la página pública.
* **RF-07 — Gestión de promociones:** Permitir al administrador crear, editar y desactivar promociones (porcentaje de descuento, precio fijo promocional o 2x1) aplicables a servicios, paquetes o productos, con fecha de inicio y fecha de fin opcionales.
* **RF-08 — Órdenes de servicio:** Registrar cada atención asociando mascota, fecha/hora, uno o varios servicios individuales, paquetes y/o promociones vigentes, estado (`Pendiente`, `En proceso`, `Finalizado`, `Cancelado`), observaciones y cálculo automático del total.
* **RF-09 — Validación de consentimiento:** Mostrar una advertencia visible (con acceso directo para cargar el archivo) si se intenta iniciar una orden para una mascota sin consentimiento informado cargado.
* **RF-10 — Historial por mascota y cliente:** Consultar el historial cronológico completo de servicios realizados, productos comprados, fechas y montos pagados.

### Módulo 3: Inventario y Ventas de Productos (CRUD independiente)
* **RF-11 — CRUD de categorías de productos:** Permitir al administrador crear, editar y desactivar categorías libremente. Precargar inicialmente:
  * Desparasitantes
  * Vitaminas
  * Juguetes
  * Shampoo
  * Toallas
  * Platos
  * Collares
* **RF-12 — CRUD de productos:** Gestionar nombre, categoría, descripción, precio de venta, stock actual, stock mínimo de alerta, fecha de vencimiento (opcional), imagen y visibilidad en la página pública.
* **RF-13 — Consulta rápida para personal operativo:** Vista de consulta y búsqueda rápida de productos con su categoría, precio actual y disponibilidad en stock.
* **RF-14 — Registro de ventas y control de stock:**
  * Registrar ventas con uno o varios productos y cantidades, asociando preferiblemente un cliente por su documento (para sumar a su historial y metas de fidelización) o permitiendo venta a `"Cliente mostrador"`.
  * Descontar automáticamente del `stock_actual` e impedir ventas si no hay existencias suficientes.
  * Resaltar productos con stock bajo o próximos a vencer.

### Módulo 4: Motor Dinámico de Fidelización y Metas (CRUD independiente)
* **RF-15 — Creación dinámica de campañas/metas de fidelización:** Permitir al administrador crear, editar, activar, pausar o finalizar publicaciones/campañas de fidelización con parámetros 100% dinámicos:
  * **Título y descripción pública** (ej.: *"¡Semana del Shampoo Gratis! Supera $50.000 en compras esta semana y reclama un shampoo gratis"*).
  * **Tipo de meta:**
    * *Por monto acumulado en dinero* (ej. superar `$50.000`).
    * *Por cantidad de compras/visitas* (ej. completar `20 compras`).
  * **Periodicidad / Vigencia (dinámica):** `Por día`, `Por semana`, `Por mes`, `Por año`, `Rango de fechas personalizado` (fecha inicio y fin) o `Histórico / Acumulativo` (sin vencimiento).
  * **Alcance (opcional):** Aplica sobre el total general (servicios + productos), solo servicios o solo productos.
  * **Recompensa:** Producto gratis (ej. shampoo), servicio gratis o descuento especial.
  * **Visibilidad pública:** Interruptor para publicarla o retirarla de la página pública.
* **RF-16 — Cálculo automático y control de redenciones:**
  * El sistema debe calcular dinámicamente el progreso de cada cliente (por su documento) únicamente con las compras/servicios realizados dentro del periodo vigente de cada campaña activa.
  * Alertar automáticamente en caja cuando un cliente alcance o supere la meta de una campaña activa.
  * Permitir marcar el premio como **Redimido/Entregado** (registrando fecha y quién lo entregó) para evitar que se reclame dos veces en el mismo periodo.

### Módulo 5: Control de Ventas, Cobro Unificado y Dashboard
* **RF-17 — Registro unificado de transacciones:** Permitir cobrar en un mismo recibo servicios prestados, paquetes y productos comprados, dejando registro exacto de: qué se hizo/vendió, cliente (documento), fecha y hora, descuentos/promociones aplicadas, método de pago y monto total.
* **RF-18 — Dashboard de ventas y control económico:**
  * Gráficos y resúmenes de ingresos y volumen de ventas filtrables por **día, semana, mes y año** (y rango de fechas personalizado).
  * Desglose comparativo entre ingresos por servicios vs. ingresos por productos.
  * Indicadores clave: total vendido en el periodo, cantidad de servicios realizados, servicios más solicitados, productos más vendidos y alertas de stock bajo.

### Módulo 6: Página Pública y Consulta de Metas
* **RF-19 — Vitrina pública conectada:** Página accesible sin login que muestre automáticamente los servicios, paquetes, promociones activas, campañas de fidelización publicadas y productos marcados como `"Visibles al público"`, con sus precios actualizados, filtros por categoría y botón de contacto (WhatsApp/ubicación).
* **RF-20 — Consultor público de fidelización por documento:**
  * Sección destacada en la página pública (ej. *"Consulta tus puntos y premios"*) donde el cliente ingresa su **número de documento**.
  * El sistema consulta las campañas de fidelización activas y muestra por cada una:
    * Nombre de la campaña, vigencia y premio.
    * Monto o cantidad de compras acumuladas en el periodo actual.
    * **Cuánto le falta exactamente** para alcanzar la meta (con barra de progreso visual).
    * Estado claro: *"En progreso"*, *"¡Meta alcanzada! Reclama tu premio en tienda"* o *"Premio ya reclamado en este periodo"*.

### Módulo 7: Seguridad — Gestión de Usuarios, Roles y Permisos (CRUD independiente)
* **RF-21 — CRUD dinámico de Roles y Permisos:** Permitir al administrador crear, editar, listar y desactivar roles personalizados (ejemplo: *Cajero*, *Peluquero*, *Supervisor*), asignándoles permisos granulares mediante casillas de verificación sobre cada módulo del sistema (gestión de propietarios/mascotas, órdenes de servicio, consulta de precios, registro de ventas, entrega de premios, CRUD de inventario/categorías, CRUD de servicios/paquetes/promociones, CRUD de campañas de fidelización, acceso al Dashboard económico y administración de usuarios/roles).
* **RF-22 — CRUD de Usuarios del sistema:** Permitir al administrador crear cuentas de personal, editar sus datos (nombre, correo, estado activo/inactivo), asignar o cambiar su rol en cualquier momento y restablecer sus contraseñas, sin eliminar físicamente usuarios que ya tengan ventas u órdenes registradas en el historial.

* **RF-23  — Configuración pública del negocio (SEO Local):** Permitir al administrador editar desde el panel los datos públicos del negocio (nombre comercial, dirección exacta, ciudad/barrio, horarios de atención, teléfono, WhatsApp, enlace de Google Maps y descripción corta) para que se muestren en la vitrina y alimenten los metadatos de Google.
---

## 3. Reglas de Negocio
1. **Autonomía total del administrador:** Ninguna categoría, servicio, paquete, precio, promoción, regla de fidelización (monto, cantidad ni periodo), usuario ni rol debe quedar fijo en el código; todo debe administrarse desde la interfaz mediante CRUD.
2. **Protección del acceso administrativo:** El rol base `Administrador` y al menos una cuenta con ese rol activo deben estar protegidos contra eliminación, desactivación o revocación total de permisos, evitando que el negocio pierda el acceso de administración por accidente.
3. **Integridad histórica:** No se eliminan físicamente registros con historial (usuarios, clientes, mascotas, servicios o productos con ventas previas); se desactivan (borrado lógico) y se conserva el precio histórico cobrado en cada transacción.
4. **Evitar cobros duplicados:** Al agregar un paquete a una orden, el sistema debe avisar o evitar que se cobren aparte los mismos servicios ya incluidos en ese paquete.
5. **Cálculo en servidor:** Todos los totales, descuentos y el cálculo de avance en campañas de fidelización deben ejecutarse en el backend para evitar manipulaciones.
6. **Privacidad en la consulta pública por documento:** La consulta pública (RF-20) **nunca** debe devolver datos personales sensibles (teléfono, correo, dirección, historial de facturas ni fichas de mascotas); solo mostrará el primer nombre del cliente (o un saludo genérico) y su progreso frente a las campañas activas.

---

## 4. Requerimientos No Funcionales
* **SEO y Posicionamiento Local (Google):**
  * La página pública debe estar optimizada para búsquedas locales de estética, baño, peluquería y productos para mascotas.
  * El panel administrativo (`/panel/*`) y `/login` deben quedar estrictamente bloqueados para buscadores (no indexables).
  * Carga rápida en móviles (optimización de imágenes y buen rendimiento en Core Web Vitals).

* **Diseño 100% Responsivo (Mobile-First):** Tanto la página pública (incluyendo la consulta por documento) como el panel administrativo deben adaptarse correctamente a **teléfonos móviles**, tablets y computadores.
* **Usabilidad y rapidez:** Interfaz en español, búsqueda instantánea por documento del cliente, nombre de mascota o nombre de producto.
* **Seguridad:** Autenticación con contraseñas encriptadas, control de acceso dinámico basado en roles y permisos (RBAC) validado en el servidor, protección básica contra consultas masivas (*rate limiting*) en el consultor público por documento y validación de tipo/tamaño en archivos subidos.

---

## 5. Plan de Implementación por Fases
* **Fase 0 — Base y Seguridad Dinámica:** Estructura del proyecto, base de datos, autenticación, CRUD de roles/permisos y usuarios (con roles semilla *Administrador* y *Recepcionista / Peluquero*) y datos semilla iniciales.
* **Fase 1 — Propietarios, Mascotas y Consentimientos:** CRUD de clientes (por documento) y mascotas, alerta visual de `¿Es bravo?` y carga de consentimiento informado.
* **Fase 2 — Servicios, Paquetes y Promociones:** CRUD independiente de servicios (incluyendo tintura/colorimetría), constructor de paquetes, promociones y órdenes de servicio.
* **Fase 3 — Inventario, Ventas y Motor de Fidelización:** CRUD de categorías y productos, vista de precios para personal operativo, cobro unificado (servicios + productos) y motor dinámico de campañas/metas con control de redención.
* **Fase 4 — Dashboard Económico:** Estadísticas y gráficos de ventas filtrables por día, semana, mes y año para los roles con permiso económico.
* **Fase 5 — Página Pública y Consulta de Metas:** Vitrina web responsiva conectada en tiempo real a servicios, paquetes, promociones, productos y el consultor público de progreso por documento.

---

## 6. Fuera de alcance (Versión 1.0)
* Historia clínica veterinaria, fórmulas médicas u hospitalización.
* Pasarela de pagos en línea (compras con tarjeta desde la página pública) y facturación electrónica ante entes tributarios.
* Aplicación móvil nativa (se cubre con la web adaptable a teléfonos).