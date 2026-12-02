CREATE TABLE `links` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`title` text NOT NULL,
	`destination` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `links_owner` ON `links` (`owner`);--> statement-breakpoint
CREATE TABLE `visits` (
	`id` text PRIMARY KEY NOT NULL,
	`link_id` text NOT NULL,
	`time` integer NOT NULL,
	`ip` text,
	`country` text,
	`agent` text
);
--> statement-breakpoint
CREATE INDEX `visits_link_time` ON `visits` (`link_id`,`time`);