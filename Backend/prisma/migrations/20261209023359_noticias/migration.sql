-- CreateTable
CREATE TABLE `noticias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `resumen` VARCHAR(220) NOT NULL,
    `contenido` TEXT NOT NULL,
    `imagen_ruta` VARCHAR(255) NULL,
    `servicio_id` INTEGER NULL,
    `paquete_id` INTEGER NULL,
    `producto_id` INTEGER NULL,
    `fecha_publicacion` DATE NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `visible_publico` BOOLEAN NOT NULL DEFAULT true,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `noticias_slug_key`(`slug`),
    INDEX `noticias_fecha_publicacion_orden_idx`(`fecha_publicacion`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `noticias` ADD CONSTRAINT `noticias_servicio_id_fkey` FOREIGN KEY (`servicio_id`) REFERENCES `servicios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `noticias` ADD CONSTRAINT `noticias_paquete_id_fkey` FOREIGN KEY (`paquete_id`) REFERENCES `paquetes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `noticias` ADD CONSTRAINT `noticias_producto_id_fkey` FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
