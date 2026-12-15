# Handoff: Uttarakhand Cab 24/7 (new front end for uttarakhand.cab)

Last updated 2026-12-15. Branch `main`. Preview: https://uttarakhand-cab-247.shotlin.in

## What this is

A new, animated front end for the client's live site https://uttarakhand.cab (a Next.js site with 198 sitemap pages and 793,018 Web impressions over 91 days). The goal: **same URLs, titles, headings, schema, text and internal links; only the UI/UX is new.** Vite multi-page app (GSAP + Lenis), deployed on Vercel. The client's dashboards and APIs stay on his existing system and are proxied through.

## Local prelaunch update · 15 December

The existing preview predates the following local work. Run `npm ci`, then `npm run check:launch` before staging. This compiles TypeScript, regenerates pages, builds and runs offline assertions. The proxy and payment checks use mocks. Real dashboard login, booking reconciliation and analytics delivery require separate staging tests.

The old site's 85 published pairs are stored in `content/data/published-fares.json`. Update this snapshot alongside the route cards in `content/data/pricing.json` when prices change. The seasonal rules in `src/tools/seasonalRentalPricing.ts` only cover 2026. Keep 2027 on request until rates are approved. Update road reports with driver-confirmed notes and actual dates.

The redesign includes site search, reader controls, inline quotes, contact and registration enquiries, guide tips, 180 restored image files, 63 additional redirects and original fragment aliases. Analytics is restricted to the canonical host outside payment paths. The Vercel header rule should noindex other hosts. Confirm it on a real preview and verify that production is indexable. The proxy now refuses the public domain as its upstream, so configure the original independent hostname before deploying. Keep the old deployment available.

## Earlier preview findings

**Pages and SEO (198 live pages, all present at the same address)**
- 202 sitemap URLs return 200 (198 pages + a few of ours). No trailing slashes. Canonicals, titles, H1s and descriptions match live.
- Each page carries the live page's own JSON-LD and meta tags (`content/data/live-head.json`). All 27 schema types present.
- Header and footer carry the live link sets and anchor text; a "Keep exploring" strip adds page-specific links. Avg internal links per page: live 38.9, ours 42.9.
- 76 old redirects ported (`vercel.json`), plus `/privacy` → `/privacy-policy`.
- `robots.txt`, `llms.txt`, `llms-full.txt` match live. The markdown home page for agents (`Accept: text/markdown`) works via `middleware.js`.

**Content**
- 44 blog posts (`content/blog`) plus live extras per post (`content/blog-live`): quick-answer box, 3/5/7-day itinerary blueprints, plan links, FAQs, the same related guides.
- 147 other pages (`content/site`), rendered by `scripts/site.mjs` with a wavy road hero. Route pages get animated fare tickets; `/taxi/from/*` and `/taxi/to/*` are animated card hubs.
- Home, About, Fleet are hand-designed; their live text is shown in a "Good to know" block (`content/site-own`).

**Tools (rebuilt, client-side, using the old site's fares)**
- `/toll-calculator`, `/road-conditions`, `/taxi-rates` (fare checker), `/route-planner`, `/distance-guide`, `/plan-trip` (trip builder + AI chat box). Code in `src/tools/`.

**Payments (Razorpay)**
- `/pay` (free amount) and `/pay/booking/<token>` (CRM payment link, noindexed). APIs in `api/` use the same contracts as the client's (create-order, verify-payment, payment-request, payment-proof-key).
- Test keys are in Vercel env only. An earlier handoff reported a successful order test. A full checkout-to-CRM-confirmation run with a real CRM link has not been done.

**Dashboards and APIs**
- `middleware.js` forwards `/cab-admin`, `/duties`, `/mcp`, `/api/mcp`, `/api/vendor-portal/*`, `/api/chat*`, `/api/agent/*`, `/api/og`, `/developers/*`, `/cli`, `/_next/*` to `LEGACY_ORIGIN`. `/cab-admin` login screen verified through the preview domain.

## What is left

1. **Set `LEGACY_ORIGIN` to the old deployment's own address before moving the domain.** The earlier handoff reported `https://uttarakhand.cab`. The local proxy rejects that value. After the DNS move it would loop to this site and the dashboards would stop loading. Needs the old project's `*.vercel.app` address from the client's Vercel account. Change it in Vercel env (Production + Preview) and redeploy.
2. **AI chat on `/plan-trip`:** our box calls `/api/chat` correctly, but the old site's own chat API returns "temporarily unavailable" (its `NVIDIA_API_KEY` is missing or invalid on his side). Fix there; our page then works unchanged.
3. **Real Razorpay end-to-end test:** pay a test amount through `/pay`, and pay a real CRM booking link on `/pay/booking/<token>`, confirm the booking shows as paid in his CRM. Then swap to live keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` in Vercel env) when the client approves.
4. **Domain cutover checklist:** compare our sitemap with live one more time; keep Cloudflare in front; submit the sitemap in Search Console; watch Coverage and Performance for two weeks; keep the old site reachable for the proxy.
5. **Vercel Git deploys are NOT connected.** A push to `main` does not deploy (checked after the last push). Connect the GitHub repo in the Vercel dashboard (Project, Settings, Git), or deploy with `vercel deploy --prod --yes`. The latest production deployment was made from commit `53796d1`; later commits only add this file.
6. **Design follow-ups (nice to have):** destination, vehicle and compare pages still use the generic guide template; a real-phone check of the new pages; the old blog index look was never compared side by side.
7. **Site verification files** the old site served (`BingSiteAuth.xml`, a `.txt` token) return 404 on live too, so nothing to carry over; Google and Facebook verification tags are copied into the page heads.

## How to work on it

```powershell
npm install
npm run dev        # runs the generators, then Vite on :5190
npm run build      # generators + production build into dist/
npm run import:live   # re-import from a fresh Firecrawl scrape (.firecrawl/site-batch.json)
```

- Generated pages (`/blog/*`, `/<route>/index.html`) are gitignored. **The source of truth is `content/`** (blog, blog-live, site, site-own, pages, data). Edit there.
- Generators: `scripts/blog.mjs`, `scripts/site.mjs`. Importers: `scripts/import-site.mjs`, `import-head.mjs`, `import-blog-live.mjs`.
- SEO plugin, sitemap, robots, llms: `vite.config.ts`. Redirects and headers: `vercel.json`. Proxy and markdown home: `middleware.js`.
- Env (Vercel only, never committed): `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `LEGACY_ORIGIN`, optional `SITE_URL`. `vercel env pull .env.local` fetches them for local work.
- Blogs are published from the client's own dashboards. There is intentionally no blog editor or publish API in this repo.

More detail and the audit numbers: `MIGRATION-PLAN.md`.
