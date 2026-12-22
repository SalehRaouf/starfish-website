# Star Fish · Tideline V9

This folder is the source of the bilingual site and its matching management dashboard. This client review build defaults all four sample trips to enquiries.

Run `npm test` with Node 24. It builds the worker in `dist/server/index.js` and exercises the routes with temporary SQLite, including publish checks, request persistence, cart recovery, simulated notification failure and permissions. No real email is sent by tests.

Use a worker host with D1-compatible binding `DB` and object store `BUCKET`. Apply both migration files in drizzle in numeric order on a new database. Use the host's own project ID. Serve the worker, never the source directory. Access to `/cms` and the management APIs is denied by default. Set `CMS_OWNER_EMAIL` through the host and only set `TRUST_AUTH_GATEWAY=true` behind a trusted identity proxy that strips the incoming `oai-authenticated-user-email` header, supplies the verified identity and cannot be bypassed via another origin. Keep this disabled on ordinary public hosting.

The server saves published content, uploads, enquiries and cart updates. The browser review adapter uses sample data for additional management screens. Checkout is a simulation. To opt into booking email configure `BOOKING_EMAIL_ENABLED=true`, `RESEND_API_KEY`, `BOOKING_FROM` and `BOOKING_TO` in the host. Do not commit credentials or customer exports.

## Client review
Run npm test on Node 24, then run `python3 preview.py --resources`, `node preview.test.mjs` and `node tracking-events.test.mjs`.
Open dist/Star-Fish-CMS.html locally in a desktop browser. View website opens the site for the same review file. Publish demo edits and reload that site view to see the changes. Use sample enquiries only. Gallery videos require supplied MP4 or WebM files up to 20 MB and 30 seconds. Star-Fish-Website.html is a separate visitor-only demonstration. Both exports keep demo data in the browser. Do not use them for production.

Tracking in the dashboard accepts public GA4 measurement and Meta Pixel IDs. The test checks format only. No tag is loaded in the review files. Keep ENABLE_TRACKING unset throughout review and staging. Existing worker databases need drizzle/0001_tracking.sql. After approval configure live IDs, consent copy, provider settings and the production flag ENABLE_TRACKING=true. Test all combinations of consent, verify page_view and PageView, view_item and ViewContent, generate_lead and Lead, whatsapp_click and Contact. Disable duplicate automatic history-based page views in the GA4 stream. Check the provider dashboards before sign-off.

### Events and privacy

Open Tracking and use the question mark for a bilingual event guide. The four independent switches are saved with Save settings. Existing projects default to all four enabled. Page and product views are independent. Switching off submitted enquiries suppresses browser and server lead reporting while keeping the enquiry inbox active. Switching off WhatsApp measurement leaves the chat link usable. The event switches govern events emitted by the site, while the service switches and consent govern script loading. Check automatic collection and container triggers separately. HTML review files save locally and send no tracking data.

## After approval and advance
The existing worker expects D1 and object-storage bindings. A Render and Supabase deployment needs a Node host adapter, PostgreSQL schema and query changes, Supabase authentication, permission checks and storage wiring. Never expose review fixtures as production data. Test using isolated staging resources before connecting the final domain. Replace the placeholder email, confirm social links, media and translations, configure verified sender and inbox, validate file uploads on the server, verify HTTPS and redirects, backups and restores, Google Search Console and sitemap, and test access from an unauthenticated browser before handover.

## Tracking extensions for review

Tracking now includes separate fields for a Google Tag Manager web container ID and a Microsoft Clarity project ID. Open links lead to the provider consoles. They use the signed-in provider account and do not grant account access. The sample values are placeholders only.

Only use a reviewed container. Configure its tags and consent controls to respect visitor choices and avoid duplicate direct integrations. GTM events are sf_page_view, sf_view_item, sf_whatsapp_click and sf_generate_lead. Each includes sf_path without query strings or form data. Review Clarity masking and sensitive routes with test data before production.

Test live site requires a published worker with tracking enabled, HTTPS, a saved ID, an enabled service, a compatible browser and visitor permission. The new site tab reports script loading, failure or missing consent to the CMS in the same browser for up to 60 seconds. A loaded script does not prove account ownership or event ingestion. Verify events independently in the provider consoles. Both standalone HTML demos always have tracking disabled.

## TrueCraft shared tracking dashboard

The shared measurement.js, tracking-admin.js and tracking.css come from Original CMS. Keep the Star Fish adapters for this worker. TikTok Pixel and Snapchat Pixel are optional alongside GA4, GTM, Meta and Clarity. Each requires its own visitor permission. Review the event map in Tracking. Cookie consent is always required and the review builds never load provider scripts.

For server-side enquiry events after approval, add GA4_MP_SECRET or META_CAPI_TOKEN with META_GRAPH_VERSION in the host secret store. For a Meta test also provide META_TEST_CODE. Enable the selected server option and the corresponding browser integration. Test saved server settings uses synthetic data and live service endpoints only when ENABLE_TRACKING is true. Confirm actual event delivery separately. No payment or purchase is created. The server requires matching public IDs and a consented browser identifier. Meta uses the request reference for deduplication. A successful GA4 server submission replaces the direct browser lead event. Avoid configuring duplicate events in GTM.
