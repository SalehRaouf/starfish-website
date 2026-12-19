# Star Fish · Tideline V9

This folder is the source of the bilingual site and its matching management dashboard. The repository root contains a separate static client demo.

Run `npm test` with Node 24. It builds the worker in `dist/server/index.js` and exercises the routes with temporary SQLite, including publish checks, request persistence, cart recovery, simulated notification failure and permissions. No real email is sent by tests.

Use a worker host with D1-compatible binding `DB` and object store `BUCKET`. Apply `drizzle/0000_star_fish.sql` on a new database. Use the host's own project ID. Serve the worker, never the source directory. Access to `/cms` and the management APIs is denied by default. Set `CMS_OWNER_EMAIL` through the host and only set `TRUST_AUTH_GATEWAY=true` behind a trusted identity proxy that strips the incoming `oai-authenticated-user-email` header, supplies the verified identity and cannot be bypassed via another origin. Keep this disabled on ordinary public hosting.

The server saves published content, uploads, enquiries and cart updates. The browser review adapter uses sample data for additional management screens. Checkout is a simulation. To opt into booking email configure `BOOKING_EMAIL_ENABLED=true`, `RESEND_API_KEY`, `BOOKING_FROM` and `BOOKING_TO` in the host. Do not commit credentials or customer exports.
