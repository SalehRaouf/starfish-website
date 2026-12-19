CREATE TABLE IF NOT EXISTS enquiries (
 id TEXT PRIMARY KEY NOT NULL,
 created TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'Open',
 notes TEXT NOT NULL DEFAULT '',
 seen INTEGER NOT NULL DEFAULT 0,
 payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS saved_carts (
 id TEXT PRIMARY KEY NOT NULL,
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 version INTEGER NOT NULL,
 status TEXT NOT NULL,
 cart TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_content (
 id INTEGER PRIMARY KEY NOT NULL,
 revision INTEGER NOT NULL,
 draft TEXT NOT NULL,
 live TEXT,
 published TEXT,
 updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS uploads (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 mime TEXT NOT NULL,
 size INTEGER NOT NULL,
 created TEXT NOT NULL
);
