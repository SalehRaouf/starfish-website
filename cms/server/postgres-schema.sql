-- Private backend schema. This file does not migrate existing SQLite data.
CREATE SCHEMA IF NOT EXISTS seabird_private;
REVOKE ALL ON SCHEMA seabird_private FROM PUBLIC, anon, authenticated;
SET LOCAL search_path TO seabird_private, pg_catalog;
CREATE TABLE IF NOT EXISTS "cms_admins" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_enquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"payload" text NOT NULL,
	"status" text DEFAULT 'New' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_history" (
	"id" text PRIMARY KEY NOT NULL,
	"payload" text NOT NULL,
	"created" text NOT NULL,
	"actor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_limits" (
	"id" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_media" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"created" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_state" (
	"id" text PRIMARY KEY NOT NULL,
	"payload" text NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"updated" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "cms_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"detail" text NOT NULL,
	"created" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cms_members" (
	"email" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"role" text NOT NULL,
	"active" integer DEFAULT 1 NOT NULL,
	"created" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cms_members_user_id_unique" ON "cms_members" ("user_id");
-- Read-path indexes: keep lists responsive as operational history grows.
CREATE INDEX IF NOT EXISTS cms_enquiries_created ON cms_enquiries(created DESC);
CREATE INDEX IF NOT EXISTS cms_history_created ON cms_history(created DESC);
CREATE INDEX IF NOT EXISTS cms_audit_created ON cms_audit(created DESC);
CREATE INDEX IF NOT EXISTS cms_media_created ON cms_media(created DESC);
CREATE INDEX IF NOT EXISTS cms_enquiries_status ON cms_enquiries(status);


CREATE TABLE IF NOT EXISTS credentials(email text PRIMARY KEY, hash text NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY,email text NOT NULL,csrf text NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS invitations(token text PRIMARY KEY,email text NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS auth_limits(key text PRIMARY KEY,count integer NOT NULL,expires bigint NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_email ON sessions(email);
CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires);
CREATE INDEX IF NOT EXISTS invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS auth_limits_expires ON auth_limits(expires);

ALTER TABLE cms_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA seabird_private FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA seabird_private REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
