import { defineConfig, loadEnv, type Plugin } from "vite";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSeo, schemaFor, llmsTxt } from "./src/seo/content";
import { card, type BlogPost } from "./src/blog/shared.js";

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

/** canonical + social preview tags for every page, plus sitemap.xml and robots.txt at build time */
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
      return html
        .replace("<!-- @seo -->", renderSeo(route))
        .replace(/(property="og:image" content=")\//, `$1${SITE}/`)
        .replace("</head>", `${tags}\n</head>`);
    },
    generateBundle() {
      const routes = Object.keys(pages()).filter((k) => k !== "404" && k !== "pay/index" && k !== "pay/booking/index").map((k) => ("/" + k.replace(/(^|\/)index$/, "")).replace(/(.)\/$/, "$1")).sort((a, b) => a.length - b.length);
      const day = new Date().toISOString().slice(0, 10);
            // a post's lastmod is the date it was written or last updated, so crawlers revisit only what changed
      const postDay = (r: string) => {
        const f = resolve(root, "content/blog", r.slice(6) + ".json");
        if (!r.startsWith("/blog/") || !existsSync(f)) return day;
        const p = JSON.parse(readFileSync(f, "utf8"));
        return p.updatedDateISO || p.dateISO || day;
      };
      const urls = routes.map((r) => `  <url><loc>${SITE}${r}</loc><lastmod>${postDay(r)}</lastmod><priority>${r === "/" ? "1.0" : r.startsWith("/blog") && r !== "/blog" ? "0.6" : "0.8"}</priority></url>`).join("\n");
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt(SITE) });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n` });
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
