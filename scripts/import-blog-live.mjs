// One-off importer: the live uttarakhand.cab blog adds parts around each post's own text (the post files in
// content/blog stay exactly as the client wrote them). This copies those parts from the Firecrawl scrape into
// content/blog-live/<slug>.json so the new design shows everything the old page showed:
//   answer   the "Quick answer" box above the article (question, answer, key facts)
//   bodies   the live text of each section, which on some posts adds itinerary blueprints and route notes
//   plan     the "Turn this guide into a real trip" links
//   related  the three "Related Guides" the old page linked to
//   faqs     the "Common Uttarakhand Travel Queries" questions and answers
// Usage: node scripts/import-blog-live.mjs .firecrawl/site-batch.json
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(readFileSync(process.argv[2] || resolve(root, ".firecrawl/site-batch.json"), "utf8"));
const by = new Map((raw.data || raw).map((it) => [new URL(it.metadata.sourceURL || it.metadata.url).pathname.replace(/\/+$/, ""), it]));
const out = resolve(root, "content/blog-live");
mkdirSync(out, { recursive: true });

const decode = (s = "") => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const rel = (u) => u.replace(/^https?:\/\/(www\.)?uttarakhand\.cab(?=\/|$)/, "") || "/";
const relinkAll = (h) => h.replace(/href="([^"]+)"/g, (_, u) => `href="${rel(decode(u))}"`);
const isLabel = (p) => p.length < 48 && !/[.?!:,|]/.test(p) && !/^[-*#>|]/.test(p) && !/\]\(/.test(p);
const glue = (line) => line.match(/^(.*?[a-z)])(?=[A-Z0-9₹~])(.+)$/);

/** clean one live markdown block: drop buttons, images and decorative labels, keep text, lists, tables, links */
function clean(body) {
  let md = body.replace(/\r/g, "").replace(/(^|[^\\])~/g, "$1\\~")
    // itinerary days: "1\n\nDay 1\n\n#### Title" → "#### Day 1 · Title"
    .replace(/(?:^|\n)\d+\n\nDay (\d+)\n\n#### /g, "\n#### Day $1 · ");
  let paras = md.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .filter((p) => !(/^(\[[^\]]*\]\([^)]*\)\s*)+$/.test(p) && /\]\((https:\/\/wa\.me|tel:)|^\[(Book|Call|WhatsApp|Message|Back to)/.test(p))) // button rows
    .filter((p) => !/^!\[[^\]]*\]\([^)]*\)$/.test(p));
  while (paras.length && isLabel(paras[paras.length - 1])) paras.pop(); // label of the next heading
  paras = paras.filter((p, i) => !(isLabel(p) && /^(Itinerary Blueprint|Local travel desk|Quick answer|\d{1,2})$/.test(p)));
  return relinkAll(marked.parse(paras.join("\n\n"))).replace(/<h4>Day (\d+) · /g, '<h4 class="itin__day"><span>Day $1</span> ');
}

let n = 0;
for (const f of readdirSync(resolve(root, "content/blog")).filter((x) => x.endsWith(".json"))) {
  const post = JSON.parse(readFileSync(resolve(root, "content/blog", f), "utf8"));
  const it = by.get("/blog/" + post.slug);
  if (!it) { console.warn("no live page for", post.slug); continue; }
  const md = it.markdown.replace(/\r/g, "");
  const blocks = md.slice(md.indexOf("\n## ")).split(/\n(?=## )/).filter((b) => b.startsWith("## "));
  const own = new Set(post.sections.map((s) => s.heading.trim()));
  const live = { answer: null, bodies: {}, plan: [], related: [], faqs: [] };
  blocks.forEach((b, i) => {
    const nl = b.indexOf("\n");
    const heading = b.slice(3, nl < 0 ? undefined : nl).trim();
    const body = nl < 0 ? "" : b.slice(nl + 1);
    if (own.has(heading)) { live.bodies[heading] = clean(body); return; }
    if (i === 0 && /\?$/.test(heading)) {
      // quick answer: first paragraph, then glued "LabelValue" facts and the route card's label/value pairs
      const ps = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const facts = [];
      const card = ps.join("\n").match(/Distance\n+([^\n]+)\n+Est\. Time\n+([^\n]+)\n+Taxi Fare\n+([^\n]+)/);
      for (const p of ps.slice(1)) { const g = !/[.]\s/.test(p) && p.length < 70 && glue(p); if (g) facts.push([g[1].trim(), g[2].trim()]); }
      if (card && !facts.length) facts.push(["Distance", card[1]], ["Est. time", card[2]], ["Taxi fare", card[3]]);
      const note = ps.find((p) => /^Fare includes/.test(p)) || "";
      live.answer = { q: heading, html: relinkAll(marked.parse(ps[0] || "")), facts, note };
      return;
    }
    if (/^Turn this guide into a real trip$/.test(heading)) {
      live.plan = [...body.matchAll(/\[([^\]→]+)→([^\]]*)\]\(([^)]+)\)/g)].map((m) => ({ title: m[1].trim(), desc: m[2].trim(), href: rel(m[3]) }));
      return;
    }
    if (/^Related Guides$/.test(heading)) {
      live.related = [...new Set([...body.matchAll(/\]\(https:\/\/uttarakhand\.cab\/blog\/([a-z0-9-]+)\)/g)].map((m) => m[1]))];
      return;
    }
    if (/Common .*Queries|FAQ|Frequently/i.test(heading)) {
      const html = it.rawHtml || "";
      for (const m of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        let j; try { j = JSON.parse(m[1]); } catch { continue; }
        for (const s of [j].flat().flatMap((x) => x["@graph"] || [x])) if (s["@type"] === "FAQPage")
          for (const q of s.mainEntity || []) if (!live.faqs.some(([x]) => x === q.name)) live.faqs.push([q.name, q.acceptedAnswer?.text || ""]);
      }
      if (!live.faqs.length) live.faqs = [...body.matchAll(/^([^\n]+\?)\n\n([^\n]+[^?\n])$/gm)].map((m) => [m[1], m[2]]);
    }
    // anything else is the closing booking box, which the post's own cta already shows
  });
  writeFileSync(resolve(out, post.slug + ".json"), JSON.stringify(live, null, 1) + "\n");
  n++;
}
console.log(`live blog extras for ${n} posts`);
