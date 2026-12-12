# Hosting and setup

1. Put the complete package in a private application directory. Configure the host to run `node server/server.mjs`. The Node server serves `site/` itself. Never expose the entire package as an Apache/Nginx public directory; data, source, configuration and backups must remain private.
2. Use Node.js 24.x, currently maintained and patched. This package was tested on Node 24.22.1. It uses Node's built-in SQLite API. Run one application process, not a cluster; use a local persistent volume, not a network/shared SQLite disk or temporary container layer.
3. Set PUBLIC_ORIGIN to the final exact HTTPS origin, with no trailing slash. Set DATA_DIR to a persistent private directory writable by the application user. Set HOST and PORT to the hosting provider's requirements. Keep LOCAL_DEVELOPMENT disabled in production. The server rejects missing/non-HTTPS production origins.
4. Enable host-managed TLS renewal, HTTP-to-HTTPS redirection and an HTTPS reverse proxy to Node. Forward all application paths, including `/admin`, `/api/`, `/login`, `/set-password` and the public website. Preserve the browser's Origin header. Do not cache API/authentication responses or log request bodies, cookies, password-reset tokens or authorization headers.
5. Create the first owner once, using the same DATA_DIR and PUBLIC_ORIGIN as the server:

       node server/manage.mjs init-owner your-registered-email@example.com

   The command outputs a private setup link. Open it, choose a unique password, then sign in at `/login`. There is no default owner account in the delivered ZIP. Treat the setup link as a credential, not a public website URL. For emergency server-side recovery use `node server/manage.mjs reset-password your-registered-email@example.com`.
6. In Users & access, add each team member's exact email and role. Use Set / reset password to produce their initial private setup link. They can subsequently use Forgot password if the mail service below is configured. Disable/delete a member to revoke access. Changing role also invalidates that member's sessions.
7. Register a Resend account, verify your sending domain, and set RESEND_API_KEY and MAIL_FROM in the host's secret environment settings. Never put them in site/ files. These enable account recovery emails only. Test a real reset from an active account's registered mailbox, including spam folder and expired/reused links. No account-specific provider configuration has been supplied. Sending to disabled or unknown users is suppressed. Recovery requests have per-account, per-connection-IP and global rate limits. The mail task is in-process and can be interrupted by restart; users may request a new link after limits expire.
8. For a local preview only, configure LOCAL_DEVELOPMENT=1, PUBLIC_ORIGIN=http://localhost:8080, HOST=127.0.0.1 and PORT=8080. Run the same start/owner commands. Local HTTP cookies omit Secure. Never expose local-development mode publicly.

## Public quote form

The shipped default is email-app mode: visitors review and send in their own email app or WhatsApp. These messages are not automatically copied into the CMS.

To save public form submissions in the Enquiries module:

- Register a Cloudflare Turnstile widget for the final hostname.
- Set TURNSTILE_SECRET privately on the server.
- Edit site/contact-config.js: mode `server`, endpoint `/api/enquiries`, turnstileSiteKey set to the widget's public key.
- Restart/redeploy as required, then verify a real submission appears in Enquiries. The server verifies Turnstile hostname and action `quote`, bounds fields/body size and rate-limits requests.

In this package, successful online submissions mean the enquiry has been **saved in the CMS**. Automatic quotation email notifications are not implemented. Password-reset emails are a separate feature. Do not use the previous static package's `/api/quote` backend here.

## Security and operations

HTTPS and infrastructure protections must be validated on your selected host. Server responses include CSP, framing protection, no-sniff, no-referrer and permission restrictions. Authenticated writes require both matching Origin and a session CSRF token. Production cookies use Secure, HttpOnly and SameSite=Strict, with an eight-hour session lifetime. Account disablement and password reset revoke effective access. Login rate limits persist in SQLite.

Per-IP limits deliberately use the actual socket peer, not untrusted forwarded headers. Behind a reverse proxy, visitors may share one limit. Configure trustworthy client-IP handling for your chosen provider or use edge rate limiting before launch; do not blindly trust X-Forwarded-For. Node request-size/time limits are not DDoS protection. Use host/CDN controls, restrict server access, patch Node and monitor disk/backup capacity.

Uploaded images/PDFs have type and signature checks and are served with no-sniff; SVG uploads are not accepted. This is not malware scanning or image re-encoding. Only grant upload rights to trusted staff. Draft-only uploads require authentication; files referenced by live content are public. Publishing a document makes it public. Removing a live file cannot erase copies already downloaded by visitors.

MFA, automatic invitation delivery, outbound enquiry notifications and a full account profile editor are not included. For stronger authentication requirements, add MFA or a vetted identity provider before deployment. Staff use registered email as their username; there is no separate nickname login.

## Build/source maintenance

The package includes ready-to-run server/cms.mjs and its readable server/cms-source.ts source. Zod 4.6.7 is bundled; its license is included. No third-party package installation is needed at runtime. To rebuild after changing cms-source.ts, install exact development tools `esbuild@0.28.2` and `zod@4.6.7` in a development checkout, then run `node build.mjs`. Re-run the test suite and check dependencies before release. Other .mjs/.js files run directly. Never edit the original Sites project expecting this independent instance to synchronize automatically.

## Release 1.1 performance and upgrade notes

Back up DATA_DIR before replacing code. Preserve it and all private environment values. No production data is bundled. New image placements are normalized from existing shared slots; review the draft and each page before publishing. Do not copy the seed database over an existing database.

Run `npm ci` in a development checkout to install the exact locked development tools, then `npm run build` after source changes. The release includes the server bundle and compressed assets; runtime does not require npm packages. If changing only site files, run `node server/compress.mjs` to refresh Brotli/gzip variants. Stale compressed variants are ignored by the server. Upload generated .br/.gz/.webp files with the rest of site/. Original photos are retained for rollback and CMS selection.

The Node server handles compression negotiation and ETag revalidation itself. Do not configure the reverse proxy to cache HTML, /api/content, /api/admin or authentication responses. Do not replace revalidation with a long static cache lifetime without adding content-hashed URLs. The CMS loads detailed enquiries only when the Enquiries tab opens, and summary counts separately. Test performance with realistic client content; there is no live speed guarantee in this package.
