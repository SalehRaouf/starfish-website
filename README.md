# Star Fish — Boat trips. Endless memories.

Single-page website for Star Fish water sports and boat trips.

| Version | File |
|---|---|
| Navy and sand gold (main) | `index.html` |
| Previous version (turquoise and orange) | `previous-version/index.html` |

Each page is one self-contained HTML file. The logos are built into the page, and copies are in `assets/logo/` (transparent PNGs: full logo and horizontal lockup, in colour and white).

## Features
- Transparent header over the hero that turns white on scroll, with the logo switching from white to colour
- Booking pop-up from every "Book" / "Enquire" button, with live price estimate and WhatsApp link
- Gallery with a large centre image, hover effects and a full-screen viewer
- Responsive layout for desktop and mobile

## Photos
Photos load from Unsplash (free Unsplash License). Replace them with your own before launch.

## Run locally
Open `index.html` in a browser, or serve the folder with any static host (e.g. GitHub Pages).

## CMS (`cms/`)
The `cms/` folder is the full Star Fish website with its content management dashboard: edit every section, prices, photos, FAQs and settings, and receive booking enquiries from the website pop-up. Start with `cms/START-HERE.md` (Arabic summary in `cms/READ-ME-AR.txt`). It needs a Node.js 24 host; GitHub Pages can show only the static pages in the root of this repo.
