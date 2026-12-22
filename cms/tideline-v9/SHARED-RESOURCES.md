# Star Fish Workspace

Run with Node 24 and Python 3.

    npm test
    python3 preview.py --resources
    node planning.test.mjs
    node guest-controls.test.mjs
    node workspace.test.mjs
    node product-desk.test.mjs
    node visitor-flow.test.mjs
    node preview.test.mjs
    node reviews-invoice.test.mjs

Open the generated CMS HTML in desktop Chrome with storage enabled. Use **View website** in the same file to test CMS changes and requests. The standalone visitor HTML has its own sample data. This is an offline demonstration for fictional records. Content publishing and inventory changes are local. The public website, payment processors and mail servers are not updated. Customer links target https://starfish-cruises-preview.onrender.com/ and require matching published data. Cart sharing embeds trip selections without names or contact details. A receiving site needs compatible cart support and the same bookable products.

## Walkthrough

1. Open Products and expand Island Hopping Cruise. Basics has the single booking mode selector. This review has no live payment provider. All trips take enquiries.
2. Options defines the offer and the pricing model. A saved option cannot switch pricing models. Create another option to change the model. A booking protects its departure and resource allocation from incompatible edits.
3. For a new option, set daily hours of 08:00 to 20:00, duration of 240 minutes and a buffer of 30 minutes. The generator offers 08:00 and 12:30. Closing at 21:00 also admits 17:00. A buffer reserves the allocated capacity after arrival. The last trip must finish on the same day by closing. The editor also accepts manual times.
4. Set the net and market price in Pricing & availability. Choose Edit availability to change weekdays, dates, duration, buffer or slot quantities. For guest pricing, split existing age ranges before adding overlapping categories. An adult is required. Services can be created here or in Content management. Choose a minimum of zero for optional extras. Add at least one option to every linked product before testing extras. Service photos are limited to 500 KB each. Browser storage limits also apply.
5. Operations → Bookings calendar shows requests, holds, confirmations and cancellations. Choose month, week or day, then a date to see times and shared capacity. Tomorrow at 16:00, the demo has nine seats used across two cruises. The private boat requires ten seats. Testing a new request consumes no seats until staff choose Review & reserve and confirm. Done changes the enquiry status only. Cancel from Bookings to release capacity.
6. Operations contains Requests, Bookings calendar, Shared resources and Reviews. Payments contains Orders, Carts, Customers, Invoice settings and Payment integration. Payment setup is simulated. The review worker and HTML reject online publishing. A verified production gateway and server transaction flow are required before enabling paid booking.

Inventory saves immediately in local browser storage, independently of content drafts. A new product needs a published content entry to be visible. The booking engine uses Abu Dhabi dates and same-day local clock times. Tests exercise the inventory engine, synthetic payment flow, guest HTML templates and CMS rendering with mock browser objects. They do not perform real transactions or real message delivery.

## Reviewing a trip

From Basics or Trip details, paste a structured brief in English or Arabic, or read a text PDF locally with PDF.js. Maximum 12 MB and 40 pages. Use headings and one list entry per line. Image scans need text extraction elsewhere. Review the selected fields before applying to the draft. The display duration does not change departure times.

Trip details → Edit policy lets you set a full refund, no refund, or up to six thresholds. Each threshold includes the exact hour shown. The final range is editable. This generates public copy in both languages and does not transact refunds. Coupons creates or associates a discount with the product.

The visitor view uses clickable dots, previous and next controls, automatic image progression and muted video playback. Private charters use a boat counter independent of the passenger mix. Fewer than five available shared seats triggers a limited availability message. Exact remaining inventory is omitted from the guest interface. The demonstration still contains local inventory data. Do not use offline files as a security boundary or with real guest information.

## Bilingual trip briefs

Use Products → New product → Basics → Import from text or PDF. The same importer is in Trip details. Try an example loads a bilingual brief without touching the draft. Review one language at a time. Switching languages leaves the other pane and its edits intact. Shared fields are saved once. Apply to draft includes selected fields in both panes. No sample button publishes anything.

Use one experience per brief, preferably starting with its name and a sentence about the trip in each language. A category is optional. State the currency, guest type or private unit, departure times with AM/PM or 24-hour notation, duration, capacity, operating days and refund terms in normal wording. Sections or bullets help with longer lists. The local parser recognizes common English and Arabic expressions. It does not translate missing content, run OCR, read every table layout, or call an AI service. Check the source, especially age bands, schedule, exceptions, and fees. Unresolved price conflicts are unselected. Conditional refunds should be configured in Edit policy. New guest rates use the existing Star Fish age presets shown in review. Confirm the private option, its date range and any resources separately before publishing. Existing options retain their own prices and inventory. An import cannot enable card payments.

## Search presentation and release

Under Basics, open Search preview & SEO. Edit the title, description and cover text in the product language you are editing. The site derives search copy from the product when overrides are empty. The dashboard and offline HTML are intentionally excluded from indexing. The standalone visitor file is a sample. Use View website in the CMS to view the same browser's published content.

The source build provides an HTTP worker with initial metadata, public navigation links, language alternates, canonical URLs, structured data, sitemap and robots routes. For release, only set PUBLIC_SITE_URL on the public worker to the exact HTTPS origin of the final website, without a path. The worker reads published site_content from its DB binding. Without both, it keeps review pages out of search. This code does not configure a Render deployment or connect a production database. A static HTML download cannot serve those routes. Verify both languages and uploaded images on the production hostname, validate the published structured data, submit /sitemap.xml in Search Console, and check indexed URLs and field performance after launch.

Run npm test, then python3 preview.py --resources, then node smart-import.test.mjs and node search.test.mjs. The tests use synthetic data, a mock browser and a test server environment.

