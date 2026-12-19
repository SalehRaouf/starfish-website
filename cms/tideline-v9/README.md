# Star Fish · Tideline V9

This folder is the source of the bilingual site and its matching management dashboard. This client review build defaults all four sample trips to enquiries.

Run `npm test` with Node 24. It builds the worker in `dist/server/index.js` and exercises the routes with temporary SQLite, including publish checks, request persistence, cart recovery, simulated notification failure and permissions. No real email is sent by tests.

Use a worker host with D1-compatible binding `DB` and object store `BUCKET`. Apply both migration files in drizzle in numeric order on a new database. Use the host's own project ID. Serve the worker, never the source directory. Access to `/cms` and the management APIs is denied by default. Set `CMS_OWNER_EMAIL` through the host and only set `TRUST_AUTH_GATEWAY=true` behind a trusted identity proxy that strips the incoming `oai-authenticated-user-email` header, supplies the verified identity and cannot be bypassed via another origin. Keep this disabled on ordinary public hosting.

The server saves published content, uploads, enquiries and cart updates. The browser review adapter uses sample data for additional management screens. Checkout is a simulation. To opt into booking email configure `BOOKING_EMAIL_ENABLED=true`, `RESEND_API_KEY`, `BOOKING_FROM` and `BOOKING_TO` in the host. Do not commit credentials or customer exports.

## Client review
Run npm test on Node 24, then python3 preview.py and node preview.test.mjs.
Open dist/Star-Fish-CMS.html locally in a desktop browser. View website opens the site for the same review file. Publish demo edits and reload that site view to see the changes. Use sample enquiries only. Gallery videos require supplied MP4 or WebM files up to 20 MB and 30 seconds. Star-Fish-Website.html is a separate visitor-only demonstration. Both exports keep demo data in the browser. Do not use them for production.

Tracking in the dashboard accepts public GA4 measurement and Meta Pixel IDs. The test checks format only. No tag is loaded in the review files. Keep ENABLE_TRACKING unset throughout review and staging. Existing worker databases need drizzle/0001_tracking.sql. After approval configure live IDs, consent copy, provider settings and the production flag ENABLE_TRACKING=true. Test all combinations of consent, verify page_view and PageView, view_item and ViewContent, generate_lead and Lead, whatsapp_click and Contact. Disable duplicate automatic history-based page views in the GA4 stream. Check the provider dashboards before sign-off.

## After approval and advance
The existing worker expects D1 and object-storage bindings. A Render and Supabase deployment needs a Node host adapter, PostgreSQL schema and query changes, Supabase authentication, permission checks and storage wiring. Never expose review fixtures as production data. Test using isolated staging resources before connecting the final domain. Replace the placeholder email, confirm social links, media and translations, configure verified sender and inbox, validate file uploads on the server, verify HTTPS and redirects, backups and restores, Google Search Console and sitemap, and test access from an unauthenticated browser before handover.
