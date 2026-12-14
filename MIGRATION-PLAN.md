# uttarakhand.cab → new design: full-site migration plan

Goal: replace the live uttarakhand.cab (Next.js) with this site **without losing search traffic**
(≈13.3K clicks and 1.17M impressions in 16 months, 202 indexed pages). Every URL Google knows
keeps working at the **same address**, with the **same content and internal links**, in the new design.

## 1. URL inventory (source: live sitemap + Search Console export, 14 Dec 2026)

| Template | URLs | Clicks (3 mo) | Impressions | Build as |
|---|---:|---:|---:|---|
| `/toll-calculator` | 1 | 3,229 | 100,232 | interactive tool (port TollCalculator) |
| `/blog/[slug]` | 44 | 2,624 | 473,897 | blog post (done) |
| `/road-conditions` | 1 | 1,218 | 35,649 | interactive tool |
| `/` home | 1 | 797 | 28,374 | existing home (keep) |
| `/sonprayag-to-gaurikund` | 1 | 301 | 21,861 | guide |
| `/taxi/[slug]` routes | 60 | 208 | 27,351 | route page (fares + road animation) |
| `/taxi-rates` | 1 | 132 | 5,472 | fares (existing /fares content) |
| `/services/[slug]` | 14 | 116 | 12,208 | service page |
| `/taxi/from/[origin]`, `/taxi/to/[destination]` | 17 | 64 | 3,502 | route hub |
| Destination guides (dehradun, rishikesh, haridwar, mussoorie, nainital, kedarnath, badrinath, jim-corbett, valley-of-flowers, char-dham…) | ~12 | ~80 | ~14,000 | destination page |
| Route landing pages (delhi-to-dehradun, dehradun-to-rishikesh, haridwar-to-kedarnath…) | ~10 | ~180 | ~16,000 | route page |
| Char Dham pages (registration, route guide, taxi rates, closing, concierge, travel kit, 2027, do-dham) | 9 | ~40 | ~4,000 | guide |
| Seasonal guides (snowfall, winter, best time, auli skiing, itineraries) | 5 | ~85 | ~18,000 | guide |
| Tools (distance-guide, route-planner, plan-trip) | 3 | ~55 | ~30,000 | tool |
| Fleet (`/fleet` + 5 vehicles), compare | 7 | ~70 | ~5,300 | vehicle page |
| Company (about, contact, gallery, why-trust-us, info, destinations, tour-packages, travel-guide, one-way-taxi, taxi, blog) | 11 | ~50 | ~1,400 | existing pages, mapped |
| Legal (privacy, terms, cancellation) | 3 | 6 | 91 | legal (done) |
| **Total in sitemap** | **198** | | | |

Not pages: ~42 misspelled `/blog/...` URLs Google picked up from bad links (they 404 on the old site too),
`www.` and `http://` variants (handled by the domain redirect), and 50 redirects in `next.config.js`
(copied into `vercel.json`).

## 2. Rules that protect rankings
1. **Same paths, no trailing slash.** The old site serves `/toll-calculator`, not `/toll-calculator/`.
   Switch `vercel.json` to `trailingSlash: false` and all canonicals/internal links to the slash-less form.
2. **Same titles, meta descriptions, H1s and body text** as the live pages (scraped), restyled only.
3. **Same internal links** between pages (the "backlinking" inside the site), so link equity flows the same way.
4. **Same structured data types** (FAQPage, BreadcrumbList, TouristTrip/Service, LocalBusiness…).
5. **Same sitemap** (all 198 URLs) and robots.txt; all 50 legacy redirects carried over.
6. **Keep the existing pages' content** for the five new-design pages: `/fares` stays, and `/taxi-rates`
   gets its own page with the old content, exactly like today.

## 3. Content pipeline
1. `firecrawl batch-scrape` every sitemap URL (markdown + raw HTML) into `.firecrawl/`.
2. `scripts/import-site.py` turns each page into `content/pages/<path>.json`:
   title, description, H1, intro, sections (heading + body HTML), FAQs, tables, internal links, JSON-LD types.
3. `scripts/blog.mjs` (renamed to `scripts/pages.mjs`) renders every JSON file through the matching template
   into a real HTML page at the same path. Vite bundles them like any other page.
4. Blog posts stay in `content/blog/*.json`. The client's dashboard publishes new posts there,
   and the next build turns them into pages.

## 4. Templates (new design, one stylesheet family, shared motion system)
- **Guide**: paper hero with a wavy road, sticky contents, chapter flags on the reading road, FAQ accordions, booking ticket.
- **Route** (`/taxi/*`, route landings): animated road from origin to destination, fare cards per vehicle, distance/time stamps, content, FAQs.
- **Destination**: postcard hero, things to do, distances, seasons, fares from Dehradun.
- **Service**: what's included, fares, how booking works, FAQs.
- **Hub** (`/taxi`, `/taxi/from/*`, `/taxi/to/*`, `/destinations`, `/travel-guide`): animated grid of linked cards.
- **Vehicle** (`/fleet/*`, compare): reuse the fleet page's vehicle art and specs.
- **Tools**: toll calculator, road conditions, distance guide, route planner, ported from the client's React logic.

## 5. Client systems (endpoints the dashboards use)
- Payments, ported exactly and verified: `/api/create-order`, `/api/verify-payment`, `/api/payment-request`,
  `/api/payment-proof-key` (same ECDSA proof key), plus `/pay/booking/<token>` and `/make-payment`.
- Dashboards (`/cab-admin`, `/duties`, `/api/vendor-portal/*`, `/api/chat*`, `/mcp`, `/api/agent/*`):
  forwarded to the client's existing backend deployment (`LEGACY_ORIGIN`), so they keep working unchanged.

## 6. Build order
1. Content import + guide template → every URL exists (coverage first).
2. Toll calculator + road conditions (top traffic).
3. Route template for the 60 `/taxi/*` pages + hubs.
4. Destinations, services, fleet, Char Dham pages.
5. Distance guide, route planner.
6. URL check: every sitemap URL returns 200 with the right title/H1/canonical; every redirect returns 308 to the right place.
7. Ship.

## Parity audit (2026-12-14)

Checked every one of the 198 live pages against the build (live raw HTML from the Firecrawl scrape vs `dist/`):

- Structured data: each page now carries the live page's JSON-LD verbatim (`content/data/live-head.json`, from `scripts/import-head.mjs`), so all 27 schema types the old site used are present on the same pages.
- Meta: keywords, robots, googlebot, facebook-domain-verification, Open Graph, Twitter and article dates copied per page. Social images still point at `/api/og`, which the middleware forwards to the old deployment.
- Internal links: the footer and header carry the live link sets with the same anchor text; links a page body had that the new layout doesn't show are added in a "Keep exploring" strip. Average unique internal links per page: live 38.9, new 42.9.
- Text: the importer no longer stops at the first booking box (it dropped later sections on pages like /char-dham and /kedarnath); the hidden package-answer block on /tour-packages is kept; blog posts get the live quick-answer box, itinerary blueprints, plan links, FAQs and the same related guides (`content/blog-live`, from `scripts/import-blog-live.mjs`); the home, about and fleet pages show the live page text in their "Good to know" block (`content/site-own`). Total words: live 254,903, new 300,649.
- robots.txt, llms.txt and llms-full.txt match the live files; images the schema and meta reference are served at the same paths.
- Dashboards and APIs: `middleware.js` forwards /cab-admin, /duties, /mcp, /api/mcp, /api/vendor-portal/*, /api/chat*, /api/agent/*, /api/og, /developers/*, /cli and /_next/* to `LEGACY_ORIGIN`.

Re-run `npm run import:live` after a fresh scrape to pick up new live content.

Before moving the uttarakhand.cab domain here: set `LEGACY_ORIGIN` to the old Next.js deployment's own address (its *.vercel.app URL), not https://uttarakhand.cab, or the proxy would loop back to this site.
