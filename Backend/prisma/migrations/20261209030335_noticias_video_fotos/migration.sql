-- AlterTable
ALTER TABLE `noticias` ADD COLUMN `video_url` VARCHAR(500) NULL;

-- CreateTable
CREATE TABLE `imagenes_noticia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `noticia_id` INTEGER NOT NULL,
    `ruta` VARCHAR(255) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `imagenes_noticia_noticia_id_orden_idx`(`noticia_id`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `imagenes_noticia` ADD CONSTRAINT `imagenes_noticia_noticia_id_fkey` FOREIGN KEY (`noticia_id`) REFERENCES `noticias`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
