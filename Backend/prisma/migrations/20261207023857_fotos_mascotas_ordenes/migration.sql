-- AlterTable
ALTER TABLE `mascotas` ADD COLUMN `foto_actualizada_en` DATETIME(3) NULL,
    ADD COLUMN `foto_ruta` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `ordenes_servicio` ADD COLUMN `foto_actualizada_en` DATETIME(3) NULL,
    ADD COLUMN `foto_ruta` VARCHAR(255) NULL;
