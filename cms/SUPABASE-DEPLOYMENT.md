# Supabase persistence upgrade — not deployed yet

This preserves the existing public site and CMS interface. The application can use PostgreSQL for accounts, credentials, sessions, drafts, published content, history and enquiries. Uploaded files use a private Supabase Storage bucket. Local SQLite remains supported for local use and existing persistent-host installations.

## Current state

- Supabase project: xosuizsweculteprdags, Frankfurt.
- Private schema `seabird_private` created; 12 tables, RLS enabled, no anonymous or ordinary Supabase-user access.
- No existing CMS records or images have been imported into that schema.
- Resend credentials and sender have not been configured or tested.
- Render currently runs the old SQLite implementation. Do not switch it until the steps below are complete.

## Required server secrets

Enter these directly in Render Environment. Never put them in GitHub, frontend files, screenshots or chat.

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | Supabase PostgreSQL connection string. Use the project's actual Session pooler endpoint if Render cannot reach direct IPv6. Prefer a restricted application login with only `seabird_private` CRUD access. |
| DATABASE_CA_CERT | Optional Supabase CA certificate if needed by the connection endpoint. TLS verification stays enabled. |
| SUPABASE_SECRET_KEY | Server-only Supabase secret key, or legacy service-role key. A publishable/anon key is insufficient. |
| RESEND_API_KEY | Sending-enabled API key for the user's Resend account. |

Other configuration:

```
SUPABASE_URL=https://xosuizsweculteprdags.supabase.co
SUPABASE_STORAGE_BUCKET=starfish-media
REQUIRE_REMOTE_STORAGE=1
CMS_OWNER_EMAIL=salehraouf55@gmail.com
LOCAL_DEVELOPMENT=0
HOST=0.0.0.0
NODE_VERSION=24
MAIL_FROM=Star Fish CMS <onboarding@resend.dev>
```

The resend.dev sender only works for the email registered on the Resend account. Verify that email before testing. For other users/client delivery, verify an owned sending domain and change MAIL_FROM. Do not modify client DNS without confirming the intended sending domain.

`PUBLIC_ORIGIN` is inferred from `RENDER_EXTERNAL_URL` by the new startup entrypoint. Set it explicitly for another host. Preserve the existing PORT supplied by the host.

## Preserve existing data before switching

Export/back up any current SQLite database and its media directory before a redeploy. The existing Free Render filesystem is temporary; restarting may lose these files. No tool can recover files already erased. The seed.json snapshot is not a backup of current CMS accounts or edits.

If a private SQLite backup is available, use:

```
node server/migrate-sqlite.mjs /private/backup/cms.sqlite /private/backup/media
```

The target database must be empty. The script does not delete or change the source, verifies uploaded bytes, preserves credential hashes, and imports rows in one transaction. Do not run startup before importing, since startup initializes empty content rows from seed.json. Uploaded objects from a failed migration may remain private; do not delete them blindly.

If the original records are unavailable, explicitly decide which content snapshot to initialize from before switching. Do not silently replace client edits with the bundled snapshot.

## Install and verify

```
npm ci
npm test
node server/setup-storage.mjs
node server/preflight.mjs
```

The storage setup script creates a private bucket with a 10 MB limit and JPG/PNG/WebP/PDF types. Existing public buckets are rejected. Application code never falls back to local media when DATABASE_URL is set. REQUIRE_REMOTE_STORAGE=1 additionally prevents silent SQLite fallback if the database URL is missing.

Render Build Command:

```
npm ci --omit=dev && node --check server/server.mjs
```

Render Start Command:

```
node server/start.mjs
```

Do not use the old startup command after switching. Owner initialization is now idempotent: an existing password is preserved. For a new account, the initial private one-use setup link appears in private logs. Do not share that URL. Future resets use Resend once configured.

## Required live acceptance checks

1. Sign in and verify owner/editor/viewer restrictions.
2. Upload a test image, add a vessel, save and publish; verify the public website.
3. Restart the Render instance; confirm the same login, published content and image still work.
4. Request a reset, confirm receipt, set a password, verify old sessions/password fail and new login works.
5. Remove test placements and publish, then delete the unused test media.
6. Verify backups independently for both PostgreSQL and object storage. `backup.mjs` remains SQLite-only and refuses to claim a remote backup.

Current automated coverage includes SQLite HTTP regression tests, PostgreSQL semantics using PGlite, and mocked Supabase Storage requests. These are not substitutes for the live checks above.
