import { homeGuide } from "./src/seo/homeGuide.ts";
import { present } from "./scripts/presentation.mjs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSeo, schemaFor, llmsTxt } from "./src/seo/content.ts";
import { card, type BlogPost } from "./src/blog/shared.js";

import { seasonalPaths, reviewed, seasonalContent } from "./scripts/seasonal.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const SKIP = new Set(["node_modules", "dist", "public", "partials", "src", "research"]);
/** the public address of the site: canonical links, social previews and the sitemap all use it */
const SITE = (process.env.SITE_URL || "https://uttarakhand.cab").replace(/\/$/, "");

/** every *.html under the project root is a page */
function pages(dir = root, out: Record<string, string> = {}) {
  for (const f of readdirSync(dir)) {
    if (SKIP.has(f) || f.startsWith(".")) continue;
    const p = resolve(dir, f);
    if (statSync(p).isDirectory()) pages(p, out);
    else if (f.endsWith(".html")) out[relative(root, p).split(sep).join("/").replace(/\.html$/, "")] = p;
  }
  return out;
}

/** <!-- @include nav.html --> pulls partials/nav.html; {{phone}} style tokens come from site tokens */
const T: Record<string, string> = {
  phone: "+91 92589 12169",
  tel: "+919258912169",
  wa: "https://wa.me/919258912169",
  email: "official.uttarakhandcab@gmail.com",
  ig: "https://www.instagram.com/uttarakhand.cab/",
  fb: "https://www.facebook.com/Uttarakhandcab247",
  maps: "https://www.google.com/maps?cid=13837625620325260460",
  year: String(new Date().getFullYear()),
};
function includes(): Plugin {
  const inc = (html: string, depth = 0): string =>
    depth > 4 ? html : html.replace(/<!--\s*@include\s+([\w.-]+)\s*-->/g, (_, f) => inc(readFileSync(resolve(root, "partials", f), "utf8"), depth + 1));
  const tok = (html: string) => html.replace(/\{\{(\w+)\}\}/g, (m, k) => T[k] ?? m);
  // the home page's newest-posts strip, rendered into the HTML so its links are crawlable
  const latest = (html: string) => html.includes("<!-- @latest -->") ? html.replace("<!-- @latest -->", () => {
    const f = resolve(root, "src/blog/latest.gen.json");
    const posts: BlogPost[] = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
    if (!posts.length) return "";
    return `<section class="sec homeblog torn" style="--bg:var(--paper-2)" aria-labelledby="hb-h">
      <div class="dz" data-doodles="pin,compass,camera,spark"></div>
      <div class="wrap">
        <div class="sec__head homeblog__head">
          <p class="kicker">From the travel blog</p>
          <h2 class="h2 split" id="hb-h">Local know-how, <em>written down.</em></h2>
          <a class="btn btn--ink magnetic" href="/blog">Read all guides</a>
        </div>
        <div class="tgrid tgrid--3">${posts.slice(0, 3).map((p, i) => card(p, i)).join("")}</div>
      </div>
    </section>`;
  }) : html;
  return {
    name: "uk-includes",
    transformIndexHtml: { order: "pre", handler: (html) => latest(tok(inc(html))) },
    handleHotUpdate({ file, server }) {
      if (file.includes(`${sep}partials${sep}`) || file.includes("/partials/")) server.ws.send({ type: "full-reload" });
    },
  };
}

/** the old site's own structured data and SEO meta, per page (scripts/import-head.mjs) */
type LiveHead = { meta: [string, string, string][]; ld: string[]; links?: [string, string][] };
const LIVE: Record<string, LiveHead> = existsSync(resolve(root, "content/data/live-head.json")) ? JSON.parse(readFileSync(resolve(root, "content/data/live-head.json"), "utf8")) : {};
/** a carried-over page says exactly what the old page said to search engines: its JSON-LD and meta tags replace ours */
/** every address this site serves, so carried-over links never point at a 404 */
const PAGE_SET = new Set(Object.keys(pages()).map((k) => ("/" + k.replace(/(^|\/)index$/, "")).replace(/(.)\/$/, "$1")));
const extraLinks: Record<string, string[]> = JSON.parse(readFileSync(resolve(root, "content/data/related-links.json"), "utf8"));
const redirects = new Map<string, string>(JSON.parse(readFileSync(resolve(root, "vercel.json"), "utf8")).redirects
  .filter((r: { source: string }) => !r.source.includes(":"))
  .map((r: { source: string; destination: string }) => [r.source, r.destination]));
function liveHead(html: string, route: string) {
  // Some archived Markdown cards were wrapped around an auto-linked URL.
  html = html.replace(/\[([^\[\]]+)\]\(<a href="(\/[^"]+)">https:\/\/uttarakhand\.cab[^<]*<\/a>\)/g,
    (_, label, href) => `<a class="route-choice" href="${href}">${label.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(<br>){2,}/g, "<br>").replace(/(\d)View$/, "$1")}</a>`)
    .replace(/src="https:\/\/uttarakhand\.cab\/_next\/image\?url=([^&"]+)[^"]*"/g, (match, value) => {
      const src = decodeURIComponent(value);
      return src.startsWith("/") && existsSync(resolve(root, "public", decodeURIComponent(src.slice(1)))) ? `src="${src}"` : match;
    }).replaceAll("undefined/km", "Quote on request");
  html = present(route, html);
  const live = LIVE[route];
  if (!live) return html;
  const keys = new Set(live.meta.map(([, k]) => k));
  html = html
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/\s*<meta (?:name|property)="([^"]+)" content="[^"]*"\s*\/?>/g, (m, k) => (keys.has(k) || /^(og|twitter|article):/.test(k) ? "" : m));
  const site = (s: string) => s.replaceAll("https://uttarakhand.cab", SITE);
  const tags = live.meta.map(([a, k, v]) => `<meta ${a}="${k}" content="${site(v)}" />`)
    .concat(live.ld.map((j) => `<script type="application/ld+json">${site(j).replace(/</g, "\\u003c")}</script>`));
  html = html.replace("</head>", tags.join("\n") + "\n</head>");
  // links the old page had that this page doesn't show yet: same targets, same anchor text, so no link equity is lost
  const have = new Set([...html.matchAll(/href="([^"#?]+)/g)].map((m) => m[1].replace(/(.)\/$/, "$1")));
  const extras: [string, string][] = (extraLinks[route] || []).map(path => [path, path.split("/").pop()!.replaceAll("-", " ").replace(/\b[a-z]/g, s => s.toUpperCase())]);
  const more = [...(live.links || []), ...extras].filter(([h]) => !have.has(h) && PAGE_SET.has(h));
  if (more.length && html.includes('<section class="night"')) html = html.replace('<section class="night"', `<nav class="morelinks wrap" aria-label="More on this topic"><p class="kicker">Keep exploring</p><ul>${more.map(([h, t]) => `<li><a href="${h}">${t.replace(/</g, "&lt;")}</a></li>`).join("")}</ul></nav>\n<section class="night"`);
  return html.replace(/(<a\b[^>]*?\shref=")(\/[^"#?]+)"/g, (tag, start, path) =>
    redirects.has(path) ? start + redirects.get(path) + '"' : tag);
}

/** the hand-designed pages (/, /about, /fleet) also carry every word of their live page, in the "Good to know" block */
const OWN_LIVE: Record<string, string> = { "/": "index", "/about": "about", "/fleet": "fleet" };
const SKIP_SEC = /^(Request a Quote|Book Your Taxi Today|Your Next Journey|Ready to Travel|Still Deciding)/i;
function liveSeo(route: string) {
  const f = OWN_LIVE[route] && resolve(root, "content/site-own", OWN_LIVE[route] + ".json");
  if (!f || !existsSync(f)) return renderSeo(route);
  const p = JSON.parse(readFileSync(f, "utf8")) as { lead: string; sections: { heading: string; kicker: string; html: string; faq: boolean }[]; faqs: [string, string][] };
  const secs = p.sections.filter((s) => !s.faq && s.html && !SKIP_SEC.test(s.heading));
  const faq = p.faqs.map(([q, a], i) => `
      <details class="faq"${i === 0 ? " open" : ""}><summary><h3>${q.replace(/</g, "&lt;")}</h3><span aria-hidden="true"></span></summary><div class="faq__a">${a}</div></details>`).join("");
  return `
  <section class="seo seo--live" aria-label="Good to know">
    <div class="wrap seo__wrap">
      <div class="seo__main">
        <p class="kicker">Good to know</p>
        ${p.lead ? `<p class="seo__lead">${p.lead}</p>` : ""}
        ${secs.map((s) => route === "/" ? homeGuide(s) : `<div class="seo__part">${s.kicker ? `<p class="kicker">${s.kicker}</p>` : ""}<h2 class="seo__h">${s.heading}</h2>${s.html}</div>`).join("\n")}
      </div>
      ${faq ? `<div class="seo__faq"><h2 class="seo__sub">Frequently asked questions</h2>${faq}</div>` : ""}
    </div>
  </section>`;
}

/** canonical + social preview tags for every page, plus sitemap.xml and robots.txt at build time */
function searchIndex() {
  const urls = Object.keys(pages()).filter(k => k !== "404" && !k.startsWith("pay/"));
  const decode = (v: string) => v.replaceAll("&amp;", "&").replaceAll("&#39;", "'").replaceAll("&quot;", '"');
  return JSON.stringify(urls.map(k => {
    const page = readFileSync(resolve(root, k + ".html"), "utf8");
    const path = ("/" + k.replace(/(^|\/)index$/, "")).replace(/(.)\/$/, "$1");
    const title = decode(page.match(/<title>([^<]+)/)?.[1] || path);
    const description = decode(page.match(/name="description" content="([^"]+)/)?.[1] || "");
    const seasonal = seasonalContent(path).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    return { path, title, description, ...(seasonal ? { seasonal } : {}) };
  }));
}

function seo(): Plugin {
  const attr = (html: string, re: RegExp) => html.match(re)?.[1] ?? "";
  return {
    name: "uk-seo",
    transformIndexHtml(html, ctx) {
      const route = ctx.path.replace(/index\.html$/, "").replace(/\.html$/, "").replace(/(.)\/$/, "$1");
      if (route === "/404" || route === "/pay" || route.startsWith("/pay/booking")) return html.replace("</head>", '<meta name="robots" content="noindex" />\n</head>');
      const url = SITE + route;
      // blog pages carry their own cover image and article type
      const ogImg = attr(html, /<meta name="x-og-image" content="([^"]*)"/);
      const ogType = attr(html, /<meta name="x-og-type" content="([^"]*)"/);
      html = html.replace(/\s*<meta name="x-og-(image|type)"[^>]*>/g, "").replace(/%SITE%/g, SITE);
      if (ogImg) html = html.replace(/(property="og:image" content=")[^"]*/, `$1${ogImg}`);
      if (ogType) html = html.replace(/(property="og:type" content=")[^"]*/, `$1${ogType}`);
      const title = attr(html, /<title>([^<]*)<\/title>/);
      const desc = attr(html, /<meta name="description" content="([^"]*)"/);
      const tags = [
        schemaFor(route, SITE, title, desc),
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:locale" content="en_IN" />`,
        !html.includes('property="og:title"') && `<meta property="og:title" content="${title}" />`,
        !html.includes('property="og:description"') && `<meta property="og:description" content="${desc}" />`,
        `<meta name="twitter:title" content="${attr(html, /property="og:title" content="([^"]*)"/) || title}" />`,
        `<meta name="twitter:description" content="${desc}" />`,
        `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="${ogImg ? 630 : 800}" />`,
        `<meta name="twitter:image" content="${SITE}${ogImg || "/img/gen/paper-himalaya-og.jpg"}" />`,
      ].filter(Boolean).join("\n");
      return liveHead(html
        .replace("<!-- @seo -->", liveSeo(route))
        .replace(/(property="og:image" content=")\//, `$1${SITE}/`)
        .replace("</head>", `${tags}\n</head>`), route);
    },
    configureServer(server) {
      server.middlewares.use("/search-index.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(searchIndex());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "search-index.json", source: searchIndex() });
      const routes = Object.keys(pages()).filter((k) => k !== "404" && k !== "pay/index" && k !== "pay/booking/index").map((k) => ("/" + k.replace(/(^|\/)index$/, "")).replace(/(.)\/$/, "$1")).sort((a, b) => a.length - b.length);

      // a post's lastmod is the date it was written or last updated, so crawlers revisit only what changed
      const postDay = (r: string) => {
        if (seasonalPaths.has(r)) return reviewed;
        const f = resolve(root, "content/blog", r.slice(6) + ".json");
        if (!r.startsWith("/blog/") || !existsSync(f)) return "";
        const p = JSON.parse(readFileSync(f, "utf8"));
        return p.updatedDateISO || p.dateISO || "";
      };
      const urls = routes.map((r) => `  <url><loc>${SITE}${r}</loc>${postDay(r) ? `<lastmod>${postDay(r)}</lastmod>` : ""}<priority>${r === "/" ? "1.0" : r.startsWith("/blog") && r !== "/blog" ? "0.6" : "0.8"}</priority></url>`).join("\n");
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      // the old site's own llms.txt / llms-full.txt (content/data), else the generated one
      for (const name of ["llms.txt", "llms-full.txt"]) {
        const f = resolve(root, "content/data", name);
        if (existsSync(f)) this.emitFile({ type: "asset", fileName: name, source: readFileSync(f, "utf8").replaceAll("https://uttarakhand.cab", SITE) });
        else if (name === "llms.txt") this.emitFile({ type: "asset", fileName: name, source: llmsTxt(SITE) });
      }
      // same rules as the old site's robots.txt (Cloudflare adds its managed AI-crawler block in front when the domain is proxied)
      const hide = ["/api/", "/developers", "/cli", "/mcp", "/duties"];
      const agents = ["Googlebot", "Bingbot", "OAI-SearchBot", "OAI-AdsBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "Claude-User", "Claude-SearchBot", "DuckAssistBot", "Amazonbot", "Meta-ExternalFetcher"];
      const blocked = ["Applebot-Extended", "GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Bytespider", "Meta-ExternalAgent"];
      const robots = [
        ["User-Agent: *", "Allow: /", "Disallow: /api/", "Disallow: /_next/", "Disallow: /admin/", "Disallow: /private/", "Disallow: /duties", "Disallow: /developers", "Disallow: /cli", "Disallow: /mcp", "Disallow: /pay/booking/", "Disallow: /*.json$"].join("\n"),
        ...agents.map((a) => [`User-Agent: ${a}`, "Allow: /", ...hide.map((h) => `Disallow: ${h}`)].join("\n")),
        ...blocked.map((a) => `User-Agent: ${a}\nDisallow: /`),
        `Sitemap: ${SITE}/sitemap.xml`,
      ].join("\n\n");
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots + "\n" });
    },
  };
}

export default defineConfig({
  plugins: [includes(), seo(), {
    // production serves /toll-calculator from toll-calculator/index.html (Vercel cleanUrls, no trailing slash); do the same in dev
    name: "clean-urls",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, q] = (req.url || "/").split("?");
        if (path !== "/" && !/\.[a-z0-9]+$/i.test(path) && !path.startsWith("/@") && !path.startsWith("/api/") && existsSync(resolve(root, "." + path.replace(/\/$/, ""), "index.html")))
          req.url = path.replace(/\/?$/, "/") + (q ? "?" + q : "");
        next();
      });
    },
  }, {
    name: "local-payment",
    async configureServer(server) {
      const env = loadEnv(server.config.mode, root, "RAZORPAY_");
      for (const name of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"]) {
        if (env[name]) process.env[name] = env[name];
      }
      const { default: payment } = await import("./api/payment.js");
      server.middlewares.use("/api/payment", payment);
      server.middlewares.use("/api/create-order", (await import("./api/create-order.js")).default);
      server.middlewares.use("/api/verify-payment", (await import("./api/verify-payment.js")).default);
      server.middlewares.use("/api/payment-request", (await import("./api/payment-request.js")).default);
      server.middlewares.use("/api/payment-proof-key", (await import("./api/payment-proof-key.js")).default);
      // /pay/booking/<token> is one page for every token
      server.middlewares.use((req, _res, next) => { if (/^\/pay\/booking\/[^/?]+/.test(req.url || "")) req.url = "/pay/booking/"; next(); });
    },
  }],
  build: { rollupOptions: { input: pages() } },
  server: { port: 5190 },
});
