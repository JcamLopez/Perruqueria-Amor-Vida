-- AlterTable
ALTER TABLE `venta_detalles` ADD COLUMN `incluye` TEXT NULL,
    ADD COLUMN `promocion_descripcion` VARCHAR(180) NULL,
    ADD COLUMN `promocion_id` INTEGER NULL;
