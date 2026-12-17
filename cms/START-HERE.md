# Star Fish website + CMS

This package is the Star Fish website (navy and sand gold design, Star Fish logo) together with its own content management system. It was adapted from the Sea Bird CMS: the server, login, roles, drafts, publishing, history, media uploads and backups are the same proven engine; the content model, dashboard and public website are new for Star Fish.

## What the dashboard controls

Every section of the Star Fish homepage is editable, and sections can be hidden or shown:

| Dashboard tab | Website part |
|---|---|
| Page sections | Hero (headline, text, buttons, highlights, photo), booking bar and pop-up text, About with checklist and photo, headings of every section, safety fact cards, footer text. Show or hide each section. |
| Experiences | Activity cards: title, label, text, price, photo and which booking option the link opens. Add, remove, reorder, duplicate. |
| Booking & prices | Experiences in the booking bar and pop-up, with price and pricing type (per person, per ski for 2 riders, per boat). |
| Requirements | Rows of the “who can ride what” table. |
| Highlights | The large photo-and-text sections (jet ski, island hopping), with steps, price, button, photo side and button colour. |
| Group packages | Package cards in the navy groups section. |
| Gallery | Gallery photos and captions; the first photo is the large centre image. |
| FAQs | Questions and answers. |
| Media library | Upload photos and place them anywhere on the site. |
| Requests | Booking enquiries sent from the website pop-up, with status (New, Contacted, Confirmed, Completed, Cancelled), private notes, WhatsApp/call/email shortcuts and CSV export. |
| Settings | Business name, slogan, currency, email, phones, WhatsApp number, address, Google Maps link, Privacy Policy and Terms text, search description. |
| History, Users & access | Unchanged from the original CMS: publication history and restore, activity log, admin/editor/viewer roles, password setup and recovery. |

## Requests and payments

The booking pop-up saves every enquiry into the dashboard. The estimated total is recalculated on the server from the published prices, so it cannot be changed by the visitor. Requests are rate-limited per visitor and protected by a hidden spam trap. If TURNSTILE_SECRET and TURNSTILE_SITE_KEY are set on the host, a Cloudflare Turnstile check is added automatically. Visitors can also send the same details on WhatsApp; those messages stay in WhatsApp.

Admins and owners can attach a gateway-issued checkout URL to a request under **Payments** and share the saved link with the guest via WhatsApp. Set `PAYMENT_LINK_HOST` on the server to the exact HTTPS checkout hostname from the merchant account. Create the link for the agreed amount in the gateway dashboard. Confirm settlement there before marking a trip confirmed. Clearing the URL removes it from the CMS. Revoke any previously shared link in the gateway dashboard.

## Photos

The starting content uses the same free Unsplash photos as the design (allowed by the site's Content Security Policy). Replace them with your own photos from the Media library before launch. Fonts are served locally (DM Sans).

## Hosting required

Use a maintained Node.js 24.x runtime, a persistent writable disk (or the Supabase setup in SUPABASE-DEPLOYMENT.md), HTTPS and a single running application instance. Read DEPLOYMENT.md for exact setup and BACKUP.md for backups.

## Login and password recovery

Your registered email is your username. There is no public registration or default password. The server administrator creates the owner through the supplied command, then the owner chooses a password using a private one-time link. Admins can add editors/viewers/admins and generate a private setup link. No invitation email is automatically sent.

The login page has Forgot password. For an enabled registered account, this sends a single-use reset link to that account's email through Resend. Recovery links expire in 30 minutes. Passwords are hashed with scrypt and are never emailed or recoverable in plaintext. Resetting the password invalidates existing sessions. Requests show a generic response so outsiders cannot use recovery to list accounts.

**Actual recovery email requires RESEND_API_KEY and MAIL_FROM on the host, a verified sending domain, and a real inbox test. No live mailbox was configured or message sent during this delivery.** Initial setup links expire after 24 hours. Share them privately with the intended person only.
