CREATE TABLE IF NOT EXISTS `cms_admins` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`status` text DEFAULT 'New' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_history` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`created` text NOT NULL,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_media` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_state` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated` text NOT NULL
);

CREATE TABLE IF NOT EXISTS `cms_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`detail` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cms_members` (
	`email` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`role` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `cms_members_user_id_unique` ON `cms_members` (`user_id`);
-- Read-path indexes: keep lists responsive as operational history grows.
CREATE INDEX IF NOT EXISTS cms_enquiries_created ON cms_enquiries(created DESC);
CREATE INDEX IF NOT EXISTS cms_history_created ON cms_history(created DESC);
CREATE INDEX IF NOT EXISTS cms_audit_created ON cms_audit(created DESC);
CREATE INDEX IF NOT EXISTS cms_media_created ON cms_media(created DESC);
CREATE INDEX IF NOT EXISTS cms_enquiries_status ON cms_enquiries(status);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS cms_recovery_requests (
 id TEXT PRIMARY KEY NOT NULL,
 email TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending',
 created TEXT NOT NULL,
 reviewed TEXT,
 reviewer TEXT
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS cms_recovery_requests_status_created ON cms_recovery_requests(status,created DESC);
