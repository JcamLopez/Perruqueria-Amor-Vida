-- AlterTable
ALTER TABLE `configuracion_negocio` ADD COLUMN `hora_limite_entrega_mascota` VARCHAR(5) NULL,
    ADD COLUMN `hora_limite_reserva_hoy` VARCHAR(5) NULL;

-- AlterTable
ALTER TABLE `perfiles_trabajador` ADD COLUMN `fecha_cerrada` DATE NULL;
