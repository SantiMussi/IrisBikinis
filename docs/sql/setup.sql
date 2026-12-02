-- Iris Bikinis: estructura + datos iniciales. Generado por `npm run sql:setup`.
-- Pegar entero en phpMyAdmin → base → pestaña SQL → Continuar.
SET time_zone = '+00:00';
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `__drizzle_migrations` (
  `id` serial PRIMARY KEY,
  `hash` text NOT NULL,
  `created_at` bigint
);

-- ── Migración 0000_init ──
CREATE TABLE `admin_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(160) NOT NULL,
	`name` varchar(120) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `admin_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_users_email_unique` UNIQUE(`email`)
);

CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(120) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`position` int NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_slug_unique` UNIQUE(`slug`)
);

CREATE TABLE `collections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(120) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`image_path` varchar(255),
	`position` int NOT NULL DEFAULT 0,
	`is_featured` boolean NOT NULL DEFAULT false,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `collections_id` PRIMARY KEY(`id`),
	CONSTRAINT `collections_slug_unique` UNIQUE(`slug`)
);

CREATE TABLE `option_values` (
	`id` int AUTO_INCREMENT NOT NULL,
	`option_id` int NOT NULL,
	`label` varchar(60) NOT NULL,
	`swatch_hex` varchar(7),
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `option_values_id` PRIMARY KEY(`id`)
);

CREATE TABLE `order_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`from_status` enum('PENDING_PAYMENT','PAID','SHIPPED','DELIVERED','CANCELLED','EXPIRED'),
	`to_status` enum('PENDING_PAYMENT','PAID','SHIPPED','DELIVERED','CANCELLED','EXPIRED'),
	`note` text,
	`actor` varchar(60) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `order_events_id` PRIMARY KEY(`id`)
);

CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`parent_id` int,
	`product_id` int,
	`variant_id` int,
	`name` varchar(160) NOT NULL,
	`options_label` varchar(200),
	`unit_price` int NOT NULL,
	`quantity` int NOT NULL,
	`line_total` int NOT NULL,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);

CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`number` varchar(20) NOT NULL,
	`access_token` varchar(64) NOT NULL,
	`status` enum('PENDING_PAYMENT','PAID','SHIPPED','DELIVERED','CANCELLED','EXPIRED') NOT NULL DEFAULT 'PENDING_PAYMENT',
	`customer_name` varchar(120) NOT NULL,
	`email` varchar(160) NOT NULL,
	`phone` varchar(40) NOT NULL,
	`dni` varchar(20),
	`shipping_method` enum('DELIVERY','PICKUP') NOT NULL,
	`shipping_zone` varchar(80),
	`street` varchar(160),
	`street_number` varchar(20),
	`apartment` varchar(40),
	`city` varchar(120),
	`province` varchar(80),
	`zip` varchar(12),
	`customer_notes` text,
	`subtotal` int NOT NULL,
	`shipping_cost` int NOT NULL DEFAULT 0,
	`total` int NOT NULL,
	`payment_provider` varchar(30) NOT NULL,
	`expires_at` datetime,
	`paid_at` datetime,
	`shipped_at` datetime,
	`delivered_at` datetime,
	`cancelled_at` datetime,
	`tracking_number` varchar(80),
	`tracking_url` varchar(255),
	`internal_notes` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_number_unique` UNIQUE(`number`)
);

CREATE TABLE `payment_proofs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`path` varchar(255) NOT NULL,
	`original_name` varchar(200) NOT NULL,
	`mime` varchar(60) NOT NULL,
	`size` int NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `payment_proofs_id` PRIMARY KEY(`id`)
);

CREATE TABLE `product_collections` (
	`product_id` int NOT NULL,
	`collection_id` int NOT NULL,
	CONSTRAINT `product_collections_product_id_collection_id_pk` PRIMARY KEY(`product_id`,`collection_id`)
);

CREATE TABLE `product_images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`option_value_id` int,
	`path` varchar(255) NOT NULL,
	`alt` varchar(200) NOT NULL DEFAULT '',
	`width` int NOT NULL,
	`height` int NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `product_images_id` PRIMARY KEY(`id`)
);

CREATE TABLE `product_options` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`name` varchar(60) NOT NULL,
	`is_color` boolean NOT NULL DEFAULT false,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `product_options_id` PRIMARY KEY(`id`)
);

CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(160) NOT NULL,
	`name` varchar(160) NOT NULL,
	`kind` enum('TOP','BOTTOM','ONE_PIECE','SET','OTHER') NOT NULL,
	`status` enum('DRAFT','ACTIVE','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
	`set_mode` enum('OWN_STOCK','COMPOSED'),
	`description` text,
	`details` text,
	`price` int NOT NULL,
	`compare_at_price` int,
	`category_id` int,
	`is_featured` boolean NOT NULL DEFAULT false,
	`is_new` boolean NOT NULL DEFAULT false,
	`size_guide` json,
	`seo_title` varchar(160),
	`seo_description` varchar(300),
	`position` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_slug_unique` UNIQUE(`slug`)
);

CREATE TABLE `rate_limits` (
	`key` varchar(191) NOT NULL,
	`count` int NOT NULL,
	`reset_at` datetime NOT NULL,
	CONSTRAINT `rate_limits_key` PRIMARY KEY(`key`)
);

CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`expires_at` datetime NOT NULL,
	`ip` varchar(64),
	`user_agent` varchar(255),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);

CREATE TABLE `set_components` (
	`set_id` int NOT NULL,
	`component_id` int NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `set_components_set_id_component_id_pk` PRIMARY KEY(`set_id`,`component_id`)
);

CREATE TABLE `settings` (
	`key` varchar(64) NOT NULL,
	`value` json NOT NULL,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `settings_key` PRIMARY KEY(`key`)
);

CREATE TABLE `variant_values` (
	`variant_id` int NOT NULL,
	`option_value_id` int NOT NULL,
	CONSTRAINT `variant_values_variant_id_option_value_id_pk` PRIMARY KEY(`variant_id`,`option_value_id`)
);

CREATE TABLE `variants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`product_id` int NOT NULL,
	`sku` varchar(64),
	`price_override` int,
	`stock` int NOT NULL DEFAULT 0,
	`reserved` int NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`position` int NOT NULL DEFAULT 0,
	CONSTRAINT `variants_id` PRIMARY KEY(`id`),
	CONSTRAINT `variants_sku_unique` UNIQUE(`sku`)
);

ALTER TABLE `option_values` ADD CONSTRAINT `option_values_option_id_product_options_id_fk` FOREIGN KEY (`option_id`) REFERENCES `product_options`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `order_events` ADD CONSTRAINT `order_events_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `order_items` ADD CONSTRAINT `order_items_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `order_items` ADD CONSTRAINT `order_items_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE set null ON UPDATE no action;

ALTER TABLE `order_items` ADD CONSTRAINT `order_items_variant_id_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON DELETE set null ON UPDATE no action;

ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `product_collections` ADD CONSTRAINT `product_collections_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `product_collections` ADD CONSTRAINT `product_collections_collection_id_collections_id_fk` FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `product_images` ADD CONSTRAINT `product_images_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `product_images` ADD CONSTRAINT `product_images_option_value_id_option_values_id_fk` FOREIGN KEY (`option_value_id`) REFERENCES `option_values`(`id`) ON DELETE set null ON UPDATE no action;

ALTER TABLE `product_options` ADD CONSTRAINT `product_options_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `products` ADD CONSTRAINT `products_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE set null ON UPDATE no action;

ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_admin_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `set_components` ADD CONSTRAINT `set_components_set_id_products_id_fk` FOREIGN KEY (`set_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `set_components` ADD CONSTRAINT `set_components_component_id_products_id_fk` FOREIGN KEY (`component_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `variant_values` ADD CONSTRAINT `variant_values_variant_id_variants_id_fk` FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `variant_values` ADD CONSTRAINT `variant_values_option_value_id_option_values_id_fk` FOREIGN KEY (`option_value_id`) REFERENCES `option_values`(`id`) ON DELETE cascade ON UPDATE no action;

ALTER TABLE `variants` ADD CONSTRAINT `variants_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE no action;

CREATE INDEX `order_events_order_idx` ON `order_events` (`order_id`);

CREATE INDEX `order_items_order_idx` ON `order_items` (`order_id`);

CREATE INDEX `orders_status_idx` ON `orders` (`status`);

CREATE INDEX `orders_expires_idx` ON `orders` (`status`,`expires_at`);

CREATE INDEX `orders_created_idx` ON `orders` (`created_at`);

CREATE INDEX `product_images_product_idx` ON `product_images` (`product_id`);

CREATE INDEX `products_status_idx` ON `products` (`status`);

CREATE INDEX `products_category_idx` ON `products` (`category_id`);

CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);

CREATE INDEX `variants_product_idx` ON `variants` (`product_id`);

INSERT INTO `__drizzle_migrations` (`hash`, `created_at`) VALUES ('9e3d74b4a8be2a442baf50edcf475608e25c9dd1ef92bb7e1bd240af2863a1c7', 1796244558202);

-- ── Datos iniciales (no pisan lo existente) ──
INSERT IGNORE INTO `settings` (`key`, `value`) VALUES ('bank', '{"holder":"","bank":"","cbu":"","alias":"","cuit":"","extraInstructions":""}');
INSERT IGNORE INTO `settings` (`key`, `value`) VALUES ('shipping', '{"pickupEnabled":true,"pickupAddress":"Castelar, Buenos Aires","pickupInstructions":"","deliveryEnabled":true,"zones":[{"id":"caba","name":"CABA","cost":0},{"id":"gba","name":"GBA","cost":0},{"id":"interior","name":"Interior del país","cost":0}],"freeShippingFrom":null}');
INSERT IGNORE INTO `settings` (`key`, `value`) VALUES ('orders', '{"reservationHours":48,"lowStockThreshold":2}');
INSERT IGNORE INTO `settings` (`key`, `value`) VALUES ('contact', '{"whatsapp":"","email":"","instagram":"iris.bikiniss","location":"Castelar, Buenos Aires"}');
INSERT IGNORE INTO `settings` (`key`, `value`) VALUES ('texts', '{"announcement":["Envíos a todo el país","Pagás por transferencia"],"heroTitle":"Bikinis para tus días de playa","heroSubtitle":"Desde Castelar a todo el país."}');
INSERT IGNORE INTO `categories` (`slug`, `name`, `position`) VALUES ('tops', 'Tops', 1);
INSERT IGNORE INTO `categories` (`slug`, `name`, `position`) VALUES ('bombachas', 'Bombachas', 2);
INSERT IGNORE INTO `categories` (`slug`, `name`, `position`) VALUES ('enterizas', 'Enterizas', 3);
INSERT IGNORE INTO `categories` (`slug`, `name`, `position`) VALUES ('conjuntos', 'Conjuntos', 4);
