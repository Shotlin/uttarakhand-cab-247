# Uttarakhand Cab 24/7

Website for Uttarakhand Cab 24/7: private cabs, Char Dham yatra and hill tours from Dehradun.
A multi-page, motion-heavy site in a paper-cut / sticker style, built for speed on phones.

## Stack

- [Vite](https://vite.dev) multi-page build (every `*.html` under the root is a page)
- TypeScript, [GSAP](https://gsap.com) (ScrollTrigger, SplitText, MotionPath, DrawSVG, Flip, Draggable), [Lenis](https://lenis.darkroom.engineering) smooth scroll
- Self-hosted fonts via Fontsource

## Develop

```bash
npm ci
npm run dev       # http://localhost:5190
npm run build     # production build into dist/
npm run preview   # serve dist/ locally
```

## Layout

| Path | What it is |
|---|---|
| `index.html`, `about/`, `book/`, `fares/`, `fleet/`, `stories/`, `tours/` | Pages |
| `404.html` | Not-found page |
| `partials/` | Shared HTML pulled in with `<!-- @include name.html -->` (head, chrome, loader, footer) |
| `src/main.ts`, `src/core.ts` | Boot, loader, shared motion (reveals, cursor, marquee, page transitions) |
| `src/pages/*.ts` | Per-page scenes, lazy-loaded |
| `src/data.ts`, `src/routes.gen.ts` | Fleet, tours and fare data |
| `public/` | Images, video, icons (served as-is) |

Business details (phone, WhatsApp, email, socials) live in one place: the `T` tokens in `vite.config.ts`, used in HTML as `{{phone}}`, `{{wa}}` and so on.

## SEO

Canonical links, Open Graph tags, `sitemap.xml` and `robots.txt` are generated at build time from the page titles and descriptions.
They use `https://uttarakhand.cab` by default. To build for another address, set `SITE_URL` (for example in Vercel's environment variables).

## Deploy

Deployed on Vercel. `vercel.json` sets the build, clean URLs with trailing slashes, long-lived caching for hashed assets, and security headers.
