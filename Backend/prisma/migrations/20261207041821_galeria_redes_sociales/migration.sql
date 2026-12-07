-- AlterTable
ALTER TABLE `configuracion_negocio` ADD COLUMN `facebook_url` VARCHAR(255) NULL,
    ADD COLUMN `instagram_url` VARCHAR(255) NULL,
    ADD COLUMN `tiktok_url` VARCHAR(255) NULL;

-- CreateTable
CREATE TABLE `publicaciones_galeria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tipo` ENUM('ANTES_DESPUES', 'VIDEO') NOT NULL,
    `titulo` VARCHAR(120) NOT NULL,
    `descripcion` VARCHAR(500) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `visible_publico` BOOLEAN NOT NULL DEFAULT true,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `imagen_antes_ruta` VARCHAR(255) NULL,
    `imagen_despues_ruta` VARCHAR(255) NULL,
    `video_url` VARCHAR(500) NULL,
    `miniatura_ruta` VARCHAR(255) NULL,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    INDEX `publicaciones_galeria_orden_idx`(`orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
