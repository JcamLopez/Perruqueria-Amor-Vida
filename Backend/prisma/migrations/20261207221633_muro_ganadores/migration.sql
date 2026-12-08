-- CreateTable
CREATE TABLE `publicaciones_ganadores` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre_ganador` VARCHAR(80) NOT NULL,
    `nombre_mascota` VARCHAR(60) NULL,
    `premio` VARCHAR(255) NOT NULL,
    `categoria_periodo` ENUM('SEMANAL', 'MENSUAL', 'ANUAL', 'RETO') NOT NULL,
    `etiqueta_periodo` VARCHAR(60) NULL,
    `campana_id` INTEGER NULL,
    `mensaje` VARCHAR(500) NULL,
    `imagen_ruta` VARCHAR(255) NULL,
    `fecha_entrega` DATE NOT NULL,
    `autorizacion_cliente` BOOLEAN NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `visible_publico` BOOLEAN NOT NULL DEFAULT true,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    INDEX `publicaciones_ganadores_orden_idx`(`orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `publicaciones_ganadores` ADD CONSTRAINT `publicaciones_ganadores_campana_id_fkey` FOREIGN KEY (`campana_id`) REFERENCES `campanas_fidelizacion`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
