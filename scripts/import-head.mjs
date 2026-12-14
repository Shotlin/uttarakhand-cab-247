// One-off importer: copies each live uttarakhand.cab page's structured data (JSON-LD) and SEO meta tags
// (keywords, robots, Open Graph, Twitter, article dates, site verification) into content/data/live-head.json,
// so every carried-over page tells search engines exactly what the old page told them.
// Usage: node scripts/import-head.mjs .firecrawl/site-batch.json
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(readFileSync(process.argv[2] || resolve(root, ".firecrawl/site-batch.json"), "utf8"));
const items = raw.data || raw;
const KEEP = /^(keywords|robots|googlebot|facebook-domain-verification|google-site-verification|msvalidate\.01|og:.+|twitter:.+|article:.+)$/;
const out = {};
for (const it of items) {
  const url = it.metadata?.sourceURL || it.metadata?.url;
  const html = it.rawHtml || "";
  if (!url || !html) continue;
  const path = new URL(url).pathname.replace(/\/+$/, "") || "/";
  const head = html.split(/<\/head>/i)[0];
  const meta = [];
  for (const m of head.matchAll(/<meta\s+([^>]+?)\/?>/gi)) {
    const a = Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((x) => [x[1].toLowerCase(), x[2]]));
    const attr = a.property ? "property" : a.name ? "name" : "";
    const key = a.property || a.name;
    if (attr && KEEP.test(key) && a.content !== undefined && !meta.some(([, k]) => k === key && !/^og:image|^article:tag/.test(k))) meta.push([attr, key, a.content]);
  }
  const ld = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => { try { return JSON.stringify(JSON.parse(m[1])); } catch { return null; } }).filter(Boolean);
  // every internal link in the page body (not the header, footer or nav), with its anchor text
  const body = html.replace(/<(header|footer|nav)\b[\s\S]*?<\/\1>/gi, "");
  const links = [];
  for (const m of body.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    let href = m[1].replace(/&amp;/g, "&").split("#")[0].split("?")[0].replace(/^https?:\/\/(www\.)?uttarakhand\.cab/, "");
    if (!href.startsWith("/") || href.startsWith("//") || /^\/(api|_next|cab-admin|duties)\b/.test(href)) continue;
    href = href.replace(/(.)\/$/, "$1");
    const text = m[2].replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, " $1 ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
    if (text && href !== path && !links.some(([h]) => h === href)) links.push([href, text.slice(0, 90)]);
  }
  out[path] = { meta, ld, links };
}
writeFileSync(resolve(root, "content/data/live-head.json"), JSON.stringify(out) + "\n");
console.log(`live head for ${Object.keys(out).length} pages`);
