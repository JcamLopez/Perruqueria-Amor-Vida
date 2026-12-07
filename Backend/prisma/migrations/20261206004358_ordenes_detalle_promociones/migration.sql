-- AlterTable
ALTER TABLE `orden_detalles` ADD COLUMN `cantidad` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `descuento_aplicado` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `incluye` TEXT NULL,
    ADD COLUMN `promocion_descripcion` VARCHAR(180) NULL,
    ADD COLUMN `promocion_id` INTEGER NULL;
