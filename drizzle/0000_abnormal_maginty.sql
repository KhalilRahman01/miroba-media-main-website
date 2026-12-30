CREATE TABLE `inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`created` integer NOT NULL,
	`email` text NOT NULL,
	`kind` text NOT NULL,
	`details` text NOT NULL
);
