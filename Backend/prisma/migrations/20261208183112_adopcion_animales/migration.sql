-- CreateTable
CREATE TABLE `animales_adopcion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(60) NOT NULL,
    `especie` ENUM('PERRO', 'GATO') NOT NULL,
    `tamano` ENUM('PEQUENO', 'MEDIANO', 'GRANDE') NOT NULL,
    `sexo` ENUM('MACHO', 'HEMBRA') NOT NULL,
    `edad_aproximada` VARCHAR(40) NOT NULL,
    `raza` VARCHAR(60) NULL,
    `vacunado` BOOLEAN NOT NULL DEFAULT false,
    `esterilizado` BOOLEAN NOT NULL DEFAULT false,
    `descripcion` VARCHAR(1000) NOT NULL,
    `estado` ENUM('DISPONIBLE', 'ADOPTADO') NOT NULL DEFAULT 'DISPONIBLE',
    `orden` INTEGER NOT NULL DEFAULT 0,
    `visible_publico` BOOLEAN NOT NULL DEFAULT true,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    INDEX `animales_adopcion_orden_idx`(`orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fotos_adopcion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `animal_id` INTEGER NOT NULL,
    `ruta` VARCHAR(255) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `fotos_adopcion_animal_id_orden_idx`(`animal_id`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `fotos_adopcion` ADD CONSTRAINT `fotos_adopcion_animal_id_fkey` FOREIGN KEY (`animal_id`) REFERENCES `animales_adopcion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
