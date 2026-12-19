# Star Fish Cruises · Abu Dhabi

Open `index.html` in a desktop browser for the bilingual visitor demo. All four sample trips accept enquiries only. Demo forms save locally in this browser. Use fictional contact details. External WhatsApp and map links are real. Analytics, live email and payments are inactive.

The matching website, dashboard, worker, migrations and tests are in [cms/tideline-v9](cms/tideline-v9/). To build the combined dashboard and visitor review, run these commands with Node 24 and Python 3 from that folder.

```sh
npm test
python3 preview.py
node preview.test.mjs
```

Open `dist/Star-Fish-CMS.html` locally. Use **Tracking** to check GA4 and Meta ID formats. **View website** opens the site associated with the demo. Keep the dashboard local. If hosting the visitor demo, serve just the standalone index file.

The older Node application in `cms/` and the earlier design in `previous-version/` are separate from this preview.
