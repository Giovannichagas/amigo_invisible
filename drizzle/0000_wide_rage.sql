CREATE TABLE `events` (
	`id` integer PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`date` text NOT NULL,
	`budget` text NOT NULL,
	`note` text NOT NULL,
	`invite` text NOT NULL,
	`status` text NOT NULL,
	`draw_id` text
);
--> statement-breakpoint
CREATE TABLE `participants` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`parent` text NOT NULL,
	`email` text NOT NULL,
	`normalized` text NOT NULL,
	`wish` text NOT NULL,
	`created` text NOT NULL,
	`encrypted` text,
	`delivery` text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `unique_child_email` ON `participants` (`normalized`,`email`);