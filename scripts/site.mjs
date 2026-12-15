// Renders every imported page of the original uttarakhand.cab (content/site/**/*.json) at its original path,
// in this site's design. Titles, descriptions, H1s, text, tables, FAQs and internal links stay as they were.
// Route pages (/taxi/<a>-to-<b>) also get fare tickets from content/data/pricing.json.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
import { resolve, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { esc, strip, relink } from "../src/blog/shared.js";

import { seasonalContent } from "./seasonal.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = resolve(root, "content/site");
const files = [];
(function walk(d) { if (!existsSync(d)) return; for (const f of readdirSync(d)) { const p = resolve(d, f); statSync(p).isDirectory() ? walk(p) : f.endsWith(".json") && files.push(p); } })(dir);
const pages = files.map((f) => JSON.parse(readFileSync(f, "utf8")));
const pricing = JSON.parse(readFileSync(resolve(root, "content/data/pricing.json"), "utf8"));
// every address that is a real page here, so breadcrumbs and route links never point at a 404
const exists = new Set(["/", "/about", "/fleet", "/blog", "/book", "/fares", "/tours", "/stories", ...pages.map((p) => p.path)]);
const routeBy = new Map(pricing.buildable.map((r) => [r.slug, r]));
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
const WA = "https://wa.me/919258912169";

// the pages written last time, so a rebuild removes pages that no longer exist (only those files, never a folder with other pages)
const MANIFEST = resolve(root, "content/.site-pages.json");
const removeEmpty = (d) => { while (d.startsWith(root + sep) && existsSync(d) && readdirSync(d).length === 0) { rmSync(d, { recursive: true }); d = dirname(d); } };
if (existsSync(MANIFEST)) for (const p of JSON.parse(readFileSync(MANIFEST, "utf8"))) { const f = resolve(root, p.slice(1), "index.html"); rmSync(f, { force: true }); removeEmpty(dirname(f)); }

const CAB = `<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="4" y="10" width="56" height="20" rx="9" fill="#fff" stroke="#16120E" stroke-width="3"/><rect x="16" y="3" width="30" height="12" rx="5" fill="#A9D6E5" stroke="#16120E" stroke-width="2.5"/><rect x="4" y="19" width="56" height="4" fill="#F2661B"/><circle cx="17" cy="31" r="5" fill="#16120E"/><circle cx="47" cy="31" r="5" fill="#16120E"/><rect x="27" y="0" width="10" height="4" rx="2" fill="#FFB21A" stroke="#16120E" stroke-width="1.5"/></svg>`;
const ROAD = "M-40 300 C 180 250, 260 110, 520 150 S 880 330, 1080 200 S 1330 70, 1500 110";
const ldjson = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const crumbName = (seg) => seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const toolFor = (path) => ({ "/toll-calculator": "toll", "/road-conditions": "roads", "/taxi-rates": "fares", "/route-planner": "planner", "/distance-guide": "distance", "/plan-trip": "trip" })[path];

function head(p) {
  const segs = p.path.split("/").filter(Boolean);
  const crumbs = [{ name: "Home", item: "%SITE%/" }, ...segs.map((s, i) => ({ name: i === segs.length - 1 ? p.h1 : crumbName(s), item: "%SITE%/" + segs.slice(0, i + 1).join("/") }))];
  const ldCrumbs = crumbs.filter((c, i) => i === crumbs.length - 1 || exists.has(c.item.replace("%SITE%", "").replace(/(.)\/$/, "$1") || "/"));
  const graph = [{ "@type": "BreadcrumbList", "@id": `%SITE%${p.path}#breadcrumb`, itemListElement: ldCrumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })) }];
  if (p.faqs.length) graph.push({ "@type": "FAQPage", "@id": `%SITE%${p.path}#faq`, mainEntity: p.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: strip(a) } })) });
  const r = routeBy.get(p.path.replace(/^\/taxi\//, ""));
  if (r) graph.push({ "@type": "TaxiService", "@id": `%SITE%${p.path}#service`, name: `${r.origin} to ${r.destination} taxi`, provider: { "@id": "%SITE%/#business" },
    areaServed: [r.origin, r.destination], offers: Object.entries(r.fare).filter(([, v]) => v).map(([k, v]) => ({ "@type": "Offer", name: k, price: v, priceCurrency: "INR" })) });
  return { crumbs: segs.length ? crumbs : [], schema: ldjson({ "@context": "https://schema.org", "@graph": graph }) };
}

function fares(r) {
  const V = [["sedan", "Sedan", "Dzire / Aura · 4 seats"], ["suv", "SUV", "Ertiga · 6 seats"], ["innova", "Innova Crysta", "6–7 seats · extra legroom"], ["tempo", "Tempo Traveller", "10+ seats · groups"]];
  return `
    <section class="fares-t" aria-label="Fixed fares">
      <div class="wrap">
        <div class="fares-t__grid">${V.map(([k, name, sub], i) => {
          const v = r.fare[k];
          const msg = `Hi, I want to book a ${name} from ${r.origin} to ${r.destination}.`;
          return `<a class="fticket${r.recommendedVehicle === k ? " is-pick" : ""}" href="${WA}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" style="--r:${[-2, 1.5, -1, 2][i]}deg" data-cursor="Book">
            ${r.recommendedVehicle === k ? `<span class="fticket__pick">Our pick</span>` : ""}
            <span class="fticket__k">${name}</span>
            <span class="fticket__p">${v ? `<b>₹<span data-count="${v}">${Number(v).toLocaleString("en-IN")}</span></b>` : "<b>Quote</b>"}</span>
            <span class="fticket__s">${sub}</span>
            <span class="fticket__go">${v ? "Book on WhatsApp" : "Ask on WhatsApp"} →</span>
          </a>`; }).join("")}
        </div>
        <p class="fares-t__note">One-way, all-inclusive: fuel, tolls, driver allowance and state taxes. Parking extra at actuals.</p>
      </div>
    </section>`;
}

function related(p) {
  const r = routeBy.get(p.path.replace(/^\/taxi\//, ""));
  if (!r) return "";
  const same = pricing.buildable.filter((x) => x.slug !== r.slug && exists.has("/taxi/" + x.slug) && (x.originKey === r.originKey || x.destinationKey === r.destinationKey)).slice(0, 8);
  if (!same.length) return "";
  return `
    <section class="sec related torn" style="--bg:var(--paper-2)" aria-labelledby="rr-h">
      <div class="dz" data-doodles="pin,car,sign,spark"></div>
      <div class="wrap">
        <div class="sec__head"><p class="kicker">More fixed-fare routes</p><h2 class="h2 split" id="rr-h">Where else <em>we drive.</em></h2></div>
        <div class="rlinks">${same.map((x) => `<a class="rlink" href="/taxi/${x.slug}"><span>${esc(x.origin)}</span><i aria-hidden="true">→</i><span>${esc(x.destination)}</span><b>${x.fare.sedan ? "from " + inr(x.fare.sedan) : "Quote"}</b></a>`).join("")}</div>
        ${[[`/taxi/from/${r.originKey}`, `All taxis from ${r.origin}`, "btn--ink magnetic"], [`/taxi/to/${r.destinationKey}`, `All taxis to ${r.destination}`, "btn--ghost"]].filter(([h]) => exists.has(h)).map(([h, t, c]) => `<a class="btn ${c}" href="${h}">${esc(t)}</a>`).join(" ").replace(/^(.+)$/, '<div class="related__foot">$1</div>')}
      </div>
    </section>`;
}

// /taxi/from/<city> and /taxi/to/<city>: a card for every fixed-fare route that starts or ends there
function hub(p) {
  const m = p.path.match(/^\/taxi\/(from|to)\/([^/]+)$/);
  if (!m) return "";
  const [, dir, key] = m;
  const list = pricing.buildable.filter((x) => (dir === "from" ? x.originKey : x.destinationKey) === key && exists.has("/taxi/" + x.slug)).sort((a, b) => (a.fare.sedan ?? 1e9) - (b.fare.sedan ?? 1e9));
  if (!list.length) return "";
  return `
    <section class="hub" aria-label="Fixed-fare routes">
      <div class="wrap">
        <div class="hub__grid">${list.map((x, i) => `<a class="hcard" href="/taxi/${x.slug}" style="--r:${[-1.5, 1, -0.5, 1.5][i % 4]}deg" data-cursor="Open">
          <span class="hcard__road" aria-hidden="true"><svg viewBox="0 0 200 40" preserveAspectRatio="none"><path d="M0 28 C 40 4, 80 38, 120 18 S 180 6, 200 14"/></svg><i></i></span>
          <span class="hcard__r"><b>${esc(x.origin)}</b><em aria-hidden="true">→</em><b>${esc(x.destination)}</b></span>
          <span class="hcard__m">${x.distanceKm} km · ${esc(x.travelTime)}</span>
          <span class="hcard__p">${x.fare.sedan ? `from ${inr(x.fare.sedan)}` : "Ask for a quote"}</span>
        </a>`).join("")}</div>
      </div>
    </section>`;
}

const anchors = JSON.parse(readFileSync(resolve(root, "content/data/section-anchors.json"), "utf8"));
const deepLinks = {
  "/tour-packages": {
    "Mussoorie - Rishikesh - Haridwar Tour": "mussoorie-rishikesh-haridwar-5d",
    "Mussoorie - Rishikesh - Haridwar - Jim Corbett - Nainital Tour": "uttarakhand-grand-circuit-7d",
    "Mussoorie Tour Package from Dehradun": "mussoorie-dehradun-3d",
    "Nainital - Bhimtal - Kainchi Dham Tour from Dehradun": "nainital-bhimtal-kainchi-dham-4d",
    "Auli - Joshimath - Badrinath Tour from Dehradun": "auli-joshimath-badrinath-5d",
  },
  "/uttarakhand-itineraries": {
    "3-Day Nainital–Kainchi Dham–Ranikhet Plan": "nainital-kainchi-ranikhet-3day",
  },
};
function linkedSection(path, html) {
  for (const [heading, id] of Object.entries(deepLinks[path] || {}))
    html = html.replace("<h3>" + heading + "</h3>", `<h3 id="${id}">${heading}</h3>`);
  return relink(html);
}
const written = [];
for (const p of pages) {
  const { crumbs, schema } = head(p);
  const r = routeBy.get(p.path.replace(/^\/taxi\//, ""));
  const tool = toolFor(p.path);
  // Imported forms can contain flattened select options. Render working controls instead.
  const secs = p.sections.filter((s, i) => s.heading !== "Request a Quote" ||
    p.sections.findIndex(t => t.heading === s.heading) === i);
  for (const s of secs) {
    if (s.heading === "Check your travel season")
      s.html = `<p>Check 2026 daily rental rates. For 2027, peak periods and trips across seasons, request a written quotation.</p>
        <div data-season><div class="quick-quote">
        <label>Travel start date<input type="date" min="2026-01-01" max="2027-12-31" id="rental-start-date"></label>
        <label>End date (optional)<input type="date" min="2026-01-01" max="2027-12-31" id="rental-end-date"></label></div>
        <output aria-live="polite">Choose a start date.</output></div><a href="/book">Ask for a trip quote</a>`;
    if (s.heading === "Start Your Char Dham Registration" || s.heading === "Send an Inquiry") {
      const yatra = p.path === "/char-dham-registration";
      s.html = `<p>${yatra ? "Request registration assistance. Only the official portal can confirm registration. Please leave out ID numbers." : "Tell us your route and any stops you need."} Review your message in WhatsApp before sending.</p>
        <form data-quick="${yatra ? "Char Dham registration assistance" : "Taxi enquiry"}" class="quick-quote" method="dialog">
          <label>Name<input name="Name" autocomplete="name" required maxlength="80"></label>
          <label>Phone<input name="Phone" autocomplete="tel" type="tel" pattern="[+]?[0-9]{8,15}" placeholder="8 to 15 digits" required></label>
          <label>Travel date<input type="date" name="date" ${yatra ? "required" : ""}></label>
          ${yatra ? '<label>Pilgrims<input name="Pilgrims" type="number" min="1" required></label><label>Yatra<select name="Yatra"><option>All four Dhams</option><option>Kedarnath</option><option>Badrinath</option><option>Do Dham</option><option>Not sure yet</option></select></label>' : '<label>Route<input name="Route" required maxlength="120"></label>'}
          <label>Notes<input name="Notes" maxlength="300"></label>
          <button class="btn btn--wa" type="submit" disabled>Review in WhatsApp</button>
        </form><noscript><a href="${WA}">Contact us on WhatsApp</a></noscript>`;
    }
    if (s.html.includes("Pickup PointSelect location") || s.html.includes("Drop destinationChoose destination"))
      s.html = '<!-- @include quote.html --><p>Review the details in WhatsApp before sending. <a href="/taxi-rates">Check published fares</a> or <a href="/book">plan a detailed booking</a>.</p>';
    if (p.path === "/taxi-rates" && s.heading === "Instant Fare Check")
      s.html = s.html.split("<p>Pickup Location")[0] + '<p><a href="#checker">Choose a route and vehicle</a> · <a href="/char-dham-taxi-rates">Compare seasonal Char Dham rates</a></p>';
    if (p.path === "/distance-guide" && s.heading === "Most-Checked Uttarakhand Road Distances")
      s.html += '<p>Planning a multi-day drive? <a href="/book">Request a quote with your overnight stops</a>.</p>';
    if (p.path === "/route-planner") s.html = s.html.split("<p>Pickup City")[0];
    if (p.path === "/uttarakhand-itineraries" && s.heading.startsWith("Build the Plan"))
      s.heading = "Local guides for each stop";
  }
  if (p.path === "/plan-trip") p.intro = "";
  if (p.path === "/route-planner") p.intro = p.intro.replace("over 60 routes", "60 routes");
  if (p.kicker.startsWith("![")) p.kicker = "";

  const toc = secs.length > 2 ? secs.map((s, i) => `<li><a href="#s${i + 1}" data-toc="s${i + 1}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(s.heading)}</a></li>`).join("") : "";
  const body = secs.map((s, i) => `
          <section class="prose__sec" id="s${i + 1}" data-mile>
            ${s.kicker ? `<p class="kicker">${esc(s.kicker)}</p>` : ""}
            ${(anchors[p.path]?.[s.heading] || []).map(id => `<span class="section-anchor" id="${id}" aria-hidden="true"></span>`).join("")}
            <h2><span class="prose__n">${String(i + 1).padStart(2, "0")}</span>${esc(s.heading)}</h2>
            ${s.faq ? `<div class="faqs">${p.faqs.map(([q, a], j) => `<details class="faq"${j === 0 ? " open" : ""}><summary><h3>${esc(q)}</h3><span aria-hidden="true"></span></summary><div class="faq__a">${relink(a)}</div></details>`).join("")}</div>` : linkedSection(p.path, s.html)}
          </section>`).join("");
  const stats = r ? `<ul class="hstats" data-up>
          <li><b data-count="${r.distanceKm}">${r.distanceKm}</b><span>km</span></li>
          <li><b>${esc(r.travelTime.replace(/\s*hours?/, ""))}</b><span>hours</span></li>
          <li><b>${r.fare.sedan ? inr(r.fare.sedan) : "Quote"}</b><span>from, all-in</span></li></ul>` : "";
  const html = `<!doctype html>
<html lang="en-IN">
<head>
  <!-- @include head.html -->
  <title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.description)}" />
  ${schema}
  <script type="module" src="/src/main.ts"></script>
</head>
<body data-page="site"${tool ? ` data-tool-page="${tool}"` : ""}>
  <!-- @include chrome.html -->
  <div class="readbar" aria-hidden="true"><div class="readbar__road"><span class="readbar__fill"></span>${secs.map((s, i) => `<i style="left:${((i + 0.5) / Math.max(secs.length, 1) * 100).toFixed(2)}%" data-flag="s${i + 1}"></i>`).join("")}<span class="readbar__cab">${CAB}</span></div></div>
  <main id="main">

    <header class="ph site__hero${r ? " site__hero--route" : ""}">
      <div class="dz" data-doodles="${r ? "pin,car,sign,peak" : "sun,peak,compass,squig"}"></div>
      <svg class="site__road" viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true"><path class="site__roadpath" d="${ROAD}"/><path class="site__dash" d="${ROAD}"/></svg>
      <span class="site__cab" aria-hidden="true">${CAB}</span>
      ${r ? `<span class="site__pin site__pin--a" aria-hidden="true">${esc(r.origin)}</span><span class="site__pin site__pin--b" aria-hidden="true">${esc(r.destination)}</span>` : ""}
      <div class="wrap ph__in">
        ${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb" data-up>${crumbs.map((c, i) => { const h = c.item.replace("%SITE%", "").replace(/(.)\/$/, "$1") || "/"; return i < crumbs.length - 1 ? (exists.has(h) ? `<a href="${h}">${esc(c.name)}</a>` : `<span>${esc(c.name)}</span>`) + `<span>/</span>` : `<span>${esc(c.name)}</span>`; }).join("")}</nav>` : ""}
        ${p.kicker ? `<p class="kicker" data-up>${esc(p.kicker)}</p>` : ""}
        <h1 class="site__h1" data-h1>${esc(p.h1)}</h1>
        ${p.lead ? `<p class="lead" data-up>${relink(p.lead)}</p>` : ""}
        ${stats}
        <div class="site__cta" data-up>
          <a class="btn btn--wa magnetic" href="${WA}?text=${encodeURIComponent(`Hi, I'd like a quote: ${p.h1}`)}" target="_blank" rel="noopener" data-cursor="Chat">WhatsApp for a quote</a>
          <a class="btn btn--ghost" href="tel:+919258912169">Call +91 92589 12169</a>
        </div>
      </div>
    </header>
    ${r ? fares(r) : ""}
    ${hub(p)}
    ${tool ? `<section class="site__tool" id="checker"><div class="wrap"><div data-tool="${tool}">${tool === "roads" ? "<p>Road reports can be out of date. Verify your route before departure.</p>" : tool === "toll" ? "<p>Delhi to Dehradun by car, one way: allow ₹670–700 on the expressway or ₹210–230 on the old highway. These are estimates.</p>" : '<a href="/book">Request a taxi quote</a>'}</div></div></section>` : ""}
    ${toc ? `<details class="wrap jump-nav"><summary>Jump to a section</summary><ol>${toc.replaceAll("data-toc=", "data-jump=")}</ol></details>` : ""}
    <div class="post__body">
      <div class="wrap post__grid${toc ? "" : " post__grid--solo"}">
        ${toc ? `<aside class="toc"><div class="toc__in"><p class="kicker">On this page</p><ol>${toc}</ol></div></aside>` : ""}
        <article class="prose">
          ${seasonalContent(p.path)}
          ${p.intro ? `<div class="prose__intro">${relink(p.intro)}</div>` : ""}${r ? body.replace(`<h3>${r.origin}${r.destination}</h3>`, `<h3>${esc(r.origin)} → ${esc(r.destination)}</h3>`) : body}
          ${p.pre ? `<details class="package-notes"><summary>Package prices, vehicle choices and inclusions</summary>${p.pre}</details>` : ""}
          <aside class="ticket" data-paper>
            <span class="ticket__stub" aria-hidden="true">Uttarakhand Cab 24/7 · Admit one</span>
            <div class="ticket__body">
              <p class="kicker">Fixed fare · no hidden charges</p>
              <h2 class="ticket__h">Book it in one message.</h2>
              <p>Fuel, tolls, driver allowance and state taxes included; parking extra at actuals. Available 24/7.</p>
              <div class="ticket__btns">
                <a class="btn btn--wa magnetic" href="${WA}?text=${encodeURIComponent(`Hi, I want to book: ${p.h1}`)}" target="_blank" rel="noopener">Book on WhatsApp</a>
                <a class="btn btn--ghost" href="tel:+919258912169">Call now</a>
              </div>
            </div>
            <span class="ticket__stamp" data-slap aria-hidden="true">24/7</span>
          </aside>
        </article>
      </div>
    </div>
    ${related(p)}
  </main>
  <!-- @include footer.html -->
</body>
</html>
`;
  const target = resolve(root, p.path.slice(1), "index.html");
  if (existsSync(target) && !(existsSync(MANIFEST) && JSON.parse(readFileSync(MANIFEST, "utf8")).includes(p.path))) { console.warn(`skip ${p.path}: a hand-made page already lives there`); continue; }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
  written.push(p.path);
}
writeFileSync(MANIFEST, JSON.stringify(written.sort(), null, 1) + "\n");
// generated pages stay out of git (content/site is the source): keep the list in .gitignore between markers
const gi = resolve(root, ".gitignore"), A = "# >>> generated by scripts/site.mjs", B = "# <<< generated by scripts/site.mjs";
const cur = existsSync(gi) ? readFileSync(gi, "utf8") : "";
const block = `${A}\n${written.sort().map((p) => `${p}/index.html`).join("\n")}\n${B}`;
const next = cur.includes(A) ? cur.replace(new RegExp(`${A}[\\s\\S]*?${B}`), block) : cur.trimEnd() + "\n\n" + block + "\n";
if (next !== cur) writeFileSync(gi, next);
console.log(`site: ${pages.length} pages`);
