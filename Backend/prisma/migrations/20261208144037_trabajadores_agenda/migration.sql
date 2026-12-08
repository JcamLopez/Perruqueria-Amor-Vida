-- AlterTable
ALTER TABLE `citas` ADD COLUMN `duracion_minutos` INTEGER NULL,
    ADD COLUMN `hora_solicitada` VARCHAR(5) NULL,
    ADD COLUMN `trabajador_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `paquetes` ADD COLUMN `duracion_minutos` INTEGER NULL;

-- AlterTable
ALTER TABLE `servicios` ADD COLUMN `duracion_minutos` INTEGER NOT NULL DEFAULT 60;

-- CreateTable
CREATE TABLE `perfiles_trabajador` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `documento` VARCHAR(20) NOT NULL,
    `telefono` VARCHAR(20) NOT NULL,
    `nombre_publico` VARCHAR(60) NOT NULL,
    `especialidad` VARCHAR(100) NULL,
    `descripcion` VARCHAR(300) NULL,
    `foto_ruta` VARCHAR(255) NULL,
    `atiende_citas` BOOLEAN NOT NULL DEFAULT true,
    `creado_en` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizado_en` DATETIME(3) NOT NULL,

    UNIQUE INDEX `perfiles_trabajador_usuario_id_key`(`usuario_id`),
    UNIQUE INDEX `perfiles_trabajador_documento_key`(`documento`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `horarios_trabajador` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `trabajador_id` INTEGER NOT NULL,
    `dia_semana` TINYINT NOT NULL,
    `hora_inicio` VARCHAR(5) NOT NULL,
    `hora_fin` VARCHAR(5) NOT NULL,
    `almuerzo_inicio` VARCHAR(5) NULL,
    `almuerzo_fin` VARCHAR(5) NULL,

    UNIQUE INDEX `horarios_trabajador_trabajador_id_dia_semana_key`(`trabajador_id`, `dia_semana`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `citas_trabajador_id_fecha_solicitada_idx` ON `citas`(`trabajador_id`, `fecha_solicitada`);

-- AddForeignKey
ALTER TABLE `citas` ADD CONSTRAINT `citas_trabajador_id_fkey` FOREIGN KEY (`trabajador_id`) REFERENCES `perfiles_trabajador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perfiles_trabajador` ADD CONSTRAINT `perfiles_trabajador_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `horarios_trabajador` ADD CONSTRAINT `horarios_trabajador_trabajador_id_fkey` FOREIGN KEY (`trabajador_id`) REFERENCES `perfiles_trabajador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
