-- CreateTable
CREATE TABLE `citas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `codigo` VARCHAR(12) NOT NULL,
    `nombre_cliente` VARCHAR(120) NOT NULL,
    `telefono` VARCHAR(20) NOT NULL,
    `documento_cliente` VARCHAR(20) NULL,
    `nombre_mascota` VARCHAR(60) NOT NULL,
    `especie` ENUM('PERRO', 'GATO') NOT NULL,
    `tamano` ENUM('PEQUENO', 'MEDIANO', 'GRANDE') NOT NULL,
    `observaciones` VARCHAR(500) NULL,
    `paquete_id` INTEGER NULL,
    `paquete_nombre` VARCHAR(120) NULL,
    `estimado` DECIMAL(12, 2) NOT NULL,
    `fecha_solicitada` DATE NOT NULL,
    `franja` ENUM('MANANA', 'TARDE') NOT NULL,
    `hora_confirmada` VARCHAR(5) NULL,
    `estado` ENUM('PENDIENTE', 'CONFIRMADA', 'ATENDIDA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
    `notas_internas` VARCHAR(1000) NULL,
    `gestionado_por_id` INTEGER NULL,
    `orden_servicio_id` INTEGER NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `citas_codigo_key`(`codigo`),
    UNIQUE INDEX `citas_orden_servicio_id_key`(`orden_servicio_id`),
    INDEX `citas_estado_fecha_solicitada_idx`(`estado`, `fecha_solicitada`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cita_servicios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cita_id` INTEGER NOT NULL,
    `servicio_id` INTEGER NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `precio` DECIMAL(12, 2) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `citas` ADD CONSTRAINT `citas_paquete_id_fkey` FOREIGN KEY (`paquete_id`) REFERENCES `paquetes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `citas` ADD CONSTRAINT `citas_gestionado_por_id_fkey` FOREIGN KEY (`gestionado_por_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `citas` ADD CONSTRAINT `citas_orden_servicio_id_fkey` FOREIGN KEY (`orden_servicio_id`) REFERENCES `ordenes_servicio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cita_servicios` ADD CONSTRAINT `cita_servicios_cita_id_fkey` FOREIGN KEY (`cita_id`) REFERENCES `citas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cita_servicios` ADD CONSTRAINT `cita_servicios_servicio_id_fkey` FOREIGN KEY (`servicio_id`) REFERENCES `servicios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Permiso de citas: se asigna a los roles que ya gestionan órdenes (los roles son dinámicos).
INSERT IGNORE INTO `permisos` (`clave`, `modulo`, `descripcion`)
VALUES ('citas.gestionar', 'Citas', 'Ver y gestionar solicitudes de cita de la página pública');

INSERT IGNORE INTO `rol_permisos` (`rol_id`, `permiso_id`)
SELECT rp.`rol_id`, nuevo.`id`
FROM `rol_permisos` rp
JOIN `permisos` ordenes ON ordenes.`id` = rp.`permiso_id` AND ordenes.`clave` = 'ordenes.gestionar'
JOIN `permisos` nuevo ON nuevo.`clave` = 'citas.gestionar';
