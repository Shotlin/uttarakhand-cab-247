// One-off importer: turns the Firecrawl scrape of the live uttarakhand.cab into content/site/<path>.json,
// one file per page, keeping each page's title, description, H1, text, tables, FAQs and internal links.
// Usage: node scripts/import-site.mjs .firecrawl/site-batch.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = process.argv[2] || resolve(root, ".firecrawl/site-batch.json");
const raw = JSON.parse(readFileSync(src, "utf8"));
const items = raw.data || raw.results || raw;

// pages this site already builds in the new design, or builds from other content
// the old interactive widget is replaced by the new tool, so its scraped labels are dropped
const TOOL_PAGES = new Set(["/toll-calculator", "/road-conditions"]);
const OWN = new Set(["/blog", "/privacy-policy", "/terms-of-service", "/cancellation-policy"]);
// hand-designed pages: their live text goes to content/site-own and is shown inside the new design's "Good to know" block
const DESIGNED = { "/": "index", "/about": "about", "/fleet": "fleet" };

const decode = (s = "") => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const text = (html = "") => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tidy = (s) => s.replace(/\s{2,}/g, " ").trim();
const rel = (u) => u.replace(/^https?:\/\/(www\.)?uttarakhand\.cab(?=\/|$)/, "") || "/";

let n = 0;
const out = process.env.OUT || resolve(root, "content/site");
mkdirSync(out, { recursive: true });
for (const it of items) {
  const meta = it.metadata || {};
  const url = meta.sourceURL || meta.url || it.url;
  if (!url) continue;
  const path = (new URL(url).pathname.replace(/\/+$/, "") || "/");
  if (OWN.has(path) || path.startsWith("/blog/")) continue;
  const html = it.rawHtml || it.html || "";
  // "~" means "about" on this site (~2.5 hr), never strikethrough
  const md = (it.markdown || "").replace(/\r/g, "").replace(/(^|[^\\])~/g, "$1\\~");

  /* ---- head: exactly what Google sees today ---- */
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] || meta.title || "").trim();
  const description = decode(html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/)?.[1] || meta.description || "");
  const h1 = tidy(text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || ""));
  const schemas = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    try { const j = JSON.parse(m[1]); return Array.isArray(j) ? j : [j]; } catch { return []; }
  });
  const flat = schemas.flatMap((s) => s["@graph"] || [s]);
  const faqs = flat.filter((s) => s["@type"] === "FAQPage").flatMap((s) => (s.mainEntity || []).map((q) => [tidy(text(q.name)), (q.acceptedAnswer?.text || "").replace(/\\u([0-9a-fA-F]{4})/g, (_, c) => String.fromCharCode(parseInt(c, 16)))]))
    .filter(([q, a], i, all) => q && a && all.findIndex(([x]) => x === q) === i);
  const types = [...new Set(flat.map((s) => s["@type"]).flat().filter(Boolean))];

  /* ---- body: markdown after the H1, split into sections at ## ---- */
  const lines = md.split("\n");
  const h1i = lines.findIndex((l) => /^#\s/.test(l));
  // answers the live page keeps visually hidden for assistants and screen readers (class="sr-only"), before the H1
  const pre = h1i > 0 && /class="sr-only"[^>]*aria-label="[^"]*answers"/i.test(html)
    ? lines.slice(0, h1i).filter((l) => !/^!\[/.test(l.trim())).join("\n").replace(/\n[^\n]{0,60}\n*$/, "") : "";
  const kicker = h1i > 0 ? lines.slice(0, h1i).map((l) => l.trim()).filter(Boolean).pop() || "" : "";
  let rest = lines.slice(h1i + 1)
    .filter((l) => !/^\s*(\[[^\]]*\]\([^)]*\)\s*)+$/.test(l))          // button rows (call / WhatsApp)
    .filter((l) => !/^!\[[^\]]*\]\([^)]*\)\s*$/.test(l))                // decorative images
    .join("\n");
  // booking boxes are replaced by the site's own booking ticket: drop each one up to the next section, keep what follows
  rest = rest.replace(/\n(?:Secure Booking\n|### Book Your )[\s\S]*?(?=\n## |$)/g, "\n");
  rest = rest.split(/\nTrip Assistant \[Call\]/)[0];

  const blocks = rest.split(/\n(?=## )/);
  let intro = blocks.shift() || "";
  // badge rows ("Fixed fare  Tolls included ...") and stray labels are decoration, not text
  const isBadge = (p) => !/[.?!:]/.test(p) && p.length < 120 && !/^[-*#|\d]/.test(p);
  let paras = intro.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const tailLabel = paras.length && isBadge(paras[paras.length - 1]) && paras[paras.length - 1].length < 40 ? paras.pop() : "";
  paras = paras.filter((p, i) => !(isBadge(p) && i !== 0) || /^\|/.test(p));
  const lead = paras.length && !/^[|#-]/.test(paras[0]) ? paras.shift() : "";
  intro = TOOL_PAGES.has(path) ? "" : paras.filter((p) => !isBadge(p)).join("\n\n");

  const label = (body) => {                                             // a short line right before the next heading becomes its kicker
    const ps = body.trimEnd().split(/\n\s*\n/);
    const last = ps[ps.length - 1]?.trim() || "";
    if (ps.length > 1 && last.length < 40 && !/[.:?|]/.test(last) && !/^[-#*]/.test(last)) return [ps.slice(0, -1).join("\n\n"), last];
    return [body, ""];
  };
  let pending = "";
  [intro, pending] = label(intro);
  if (tailLabel && !pending) pending = tailLabel;
  const sections = [];
  for (const b of blocks) {
    const nl = b.indexOf("\n");
    const heading = tidy(b.slice(3, nl < 0 ? undefined : nl).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\\~/g, "~"));
    let body = nl < 0 ? "" : b.slice(nl + 1);
    let next;
    [body, next] = label(body);
    const isFaq = /faq|frequently asked|common questions/i.test(heading);
    if (path === "/road-conditions" && /→/.test(heading)) { pending = ""; continue; } // the status board shows these
    sections.push({ kicker: /coming soon|uttarakhand cab|^\d/i.test(pending) ? "" : pending, heading, html: isFaq && faqs.length ? "" : marked.parse(body.trim()), faq: isFaq && faqs.length > 0 });
    pending = next;
  }
  // scraped label/value runs become a proper definition list; glued duplicates of the lead paragraph are dropped
  const GLUED = /<p>(?:Distance|Travel time|Sedan fare|SUV fare|Innova Crysta fare|Tempo Traveller fare|Recommended vehicle|Best time to travel)(?=[0-9₹A-Z])[^<]*<\/p>\s*/g;
  const PAIRS = /(?:<p>(?:Distance|Travel Time|Taxi Fare|Best Time|Ideal Mode)<\/p>\s*<p>[^<]*<\/p>\s*)+/g;
  const kv = (h) => h.replace(/\\u([0-9a-fA-F]{4})/g, (_, c) => String.fromCharCode(parseInt(c, 16)))
    .replace(GLUED, "")
    .replace(PAIRS, (run) => `<dl class="kv">${[...run.matchAll(/<p>([^<]*)<\/p>\s*<p>([^<]*)<\/p>/g)].map((m) => `<div><dt>${m[1]}</dt><dd>${m[2]}</dd></div>`).join("")}</dl>\n`);
  const relinkAll = (h) => h.replace(/href="([^"]+)"/g, (_, u) => `href="${rel(decode(u))}"`);
  const page = {
    path, title, description, h1: h1 || tidy(lines[h1i]?.slice(2) || ""), kicker,
    lead: kv(relinkAll(marked.parseInline(lead || ""))), intro: kv(relinkAll(marked.parse(intro || ""))),
    sections: sections.map((s) => ({ ...s, heading: kv(s.heading), kicker: kv(s.kicker), html: kv(relinkAll(s.html)) })).filter((s) => s.html || s.faq),
    faqs, schemaTypes: types,
    pre: pre ? relinkAll(marked.parse(pre)) : "",
    ogImage: rel(decode(html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/)?.[1] || "")),
  };
  const file = DESIGNED[path] ? resolve(process.env.OUT_OWN || resolve(root, "content/site-own"), DESIGNED[path] + ".json") : resolve(out, path.slice(1) + ".json");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(page, null, 1) + "\n");
  n++;
}
console.log(`imported ${n} pages into content/site/`);
