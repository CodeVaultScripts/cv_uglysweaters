CREATE TABLE IF NOT EXISTS `cv_uglysweater_designs` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `owner` VARCHAR(64) NOT NULL,
    `owner_name` VARCHAR(100) DEFAULT NULL,
    `label` VARCHAR(40) NOT NULL,
    `image` LONGTEXT NOT NULL,
    `icon` MEDIUMTEXT DEFAULT NULL,
    `knitted` INT NOT NULL DEFAULT 0,
    `archived` TINYINT(1) NOT NULL DEFAULT 0,
    `banned` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `owner` (`owner`)
);
