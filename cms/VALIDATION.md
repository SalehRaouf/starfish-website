# Validation — Star Fish CMS 2.0.0 (12 December 2026)

Checked locally (Node.js 22 with built-in SQLite, local development mode):

- 28 automated checks pass: `node --test tests/cms.test.mjs tests/operations.test.mjs tests/migration.test.mjs tests/reset.test.mjs`.
  New checks cover Star Fish content: gallery photos and media protection, restoring history with deleted photos, duplicate booking options, broken booking links, untrusted image hosts, PDFs rejected as photos, independent photo placements, and public bookings (validation, spam trap, duplicate-safe request IDs, server-side price calculation, status updates).
- `tests/postgres.test.mjs` and `tests/storage.test.mjs` need `@electric-sql/pglite` and `@supabase/supabase-js` from `npm install`; they were not run here. The PostgreSQL/Supabase code is unchanged from the original CMS.
- Browser walkthrough: sign in, edit hero headline, change a price, hide the safety section, add an FAQ, save, publish, confirm the live website changed; send a booking from the pop-up, see it in Bookings with the server-calculated estimate, change its status.

Not checked here: real hosting, HTTPS, Resend email delivery, Cloudflare Turnstile, Supabase. Configure and test these on the host before launch.
