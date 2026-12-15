// Builds the blog from content/blog/*.json into real pages that Vite then bundles:
//   blog/index.html            the journal (all posts, filters, search)
//   blog/<slug>/index.html     one page per post, fully rendered for search engines
//   src/blog/latest.gen.json   the newest posts, for the home page teaser
// Runs before `vite` and `vite build` (see package.json). Generated files are not committed.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { guideTip } from "./guide-tips.mjs";
import { esc, strip, articleBody, toc, card, fmtDate, readTime, md } from "../src/blog/shared.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = resolve(root, "content/blog");
const out = resolve(root, "blog");

const posts = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => {
  const p = JSON.parse(readFileSync(resolve(dir, f), "utf8"));
  if (!p.readTime) p.readTime = readTime(p);
  return p;
}).sort((a, b) => (b.dateISO).localeCompare(a.dateISO) || a.title.localeCompare(b.title));
const known = new Set(posts.map((p) => p.slug));

// clear previously generated post folders
if (existsSync(out)) for (const f of readdirSync(out)) rmSync(resolve(out, f), { recursive: true, force: true });

const ldjson = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const ogImage = (p) => p.image.replace(/\.webp$/, "-og.jpg");

const COVER_CAB = `<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="4" y="10" width="56" height="20" rx="9" fill="#fff" stroke="#16120E" stroke-width="3"/><rect x="16" y="3" width="30" height="12" rx="5" fill="#A9D6E5" stroke="#16120E" stroke-width="2.5"/><rect x="4" y="19" width="56" height="4" fill="#F2661B"/><circle cx="17" cy="31" r="5" fill="#16120E"/><circle cx="47" cy="31" r="5" fill="#16120E"/><rect x="27" y="0" width="10" height="4" rx="2" fill="#FFB21A" stroke="#16120E" stroke-width="1.5"/></svg>`;

function page({ title, desc, body, data, head = "" }) {
  return `<!doctype html>
<html lang="en-IN">
<head>
  <!-- @include head.html -->
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
${head}
  <script type="module" src="/src/main.ts"></script>
</head>
<body data-page="${data}">
  <!-- @include chrome.html -->
${body}
  <!-- @include footer.html -->
</body>
</html>
`;
}

// what the live page showed around the post's own text (scripts/import-blog-live.mjs): quick answer, plan links, FAQs, related guides
const liveFor = (slug) => { const f = resolve(root, "content/blog-live", slug + ".json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
function answerBox(a) {
  if (!a) return "";
  return `
      <aside class="qa" data-paper aria-labelledby="qa-h">
        <p class="kicker">Quick answer</p>
        <h2 class="qa__h" id="qa-h">${esc(a.q)}</h2>
        <div class="qa__a">${a.html}</div>
        ${a.facts.length ? `<dl class="qa__facts">${a.facts.map(([k, v], i) => `<div style="--r:${[-1.2, 0.8, -0.6, 1.1, -0.9][i % 5]}deg"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
        ${a.note ? `<p class="qa__note">${esc(a.note)}</p>` : ""}
      </aside>`;
}
function extras(live) {
  if (!live) return "";
  const plan = live.plan.length ? `
      <section class="prose__sec plan" id="plan" data-mile>
        <p class="kicker">Plan the journey</p>
        <h2>Turn this guide into a real trip</h2>
        <p>Check the relevant taxi service or published fares for your route, then message us with your dates for availability.</p>
        <div class="plan__grid">${live.plan.map((x) => `<a class="plan__card" href="${x.href}"><b>${esc(x.title)}</b><span>${esc(x.desc)}</span><i aria-hidden="true">→</i></a>`).join("")}</div>
      </section>` : "";
  const faqs = live.faqs.length ? `
      <section class="prose__sec" id="faq" data-mile>
        <h2>Common Uttarakhand Travel Queries</h2>
        <div class="faqs">${live.faqs.map(([q, a], j) => `<details class="faq"${j === 0 ? " open" : ""}><summary><h3>${esc(q)}</h3><span aria-hidden="true"></span></summary><div class="faq__a"><p>${esc(a)}</p></div></details>`).join("")}</div>
      </section>` : "";
  return plan + faqs;
}

/* ---------- one page per post ---------- */
for (const post of posts) {
  const live = liveFor(post.slug);
  // the live page's text for each section (same words, plus its itinerary blueprints and route notes)
  const p = live ? { ...post, sections: post.sections.map((s) => ({ ...s, body: live.bodies[s.heading.trim()] || s.body })) } : post;
  const related = (live?.related || []).map((s) => posts.find((q) => q.slug === s)).filter(Boolean).slice(0, 3);
  for (const q of posts) if (related.length < 3 && q.slug !== p.slug && q.category === p.category && !related.includes(q)) related.push(q);
  for (const q of posts) if (related.length < 3 && q.slug !== p.slug && !related.includes(q)) related.push(q);
  const n = p.sections.length;
  const flags = p.sections.map((s, i) => `<i style="left:${((i + 0.5) / n * 100).toFixed(2)}%" data-flag="s${i + 1}" title="${esc(s.heading)}"></i>`).join("");
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting", "@id": `%SITE%/blog/${p.slug}#article`, headline: p.title, description: p.metaDescription,
        image: `%SITE%${ogImage(p)}`, datePublished: p.dateISO, dateModified: p.updatedDateISO || p.dateISO,
        author: { "@type": "Organization", name: p.author, url: "%SITE%/about/" },
        publisher: { "@id": "%SITE%/#business" }, mainEntityOfPage: `%SITE%/blog/${p.slug}`,
        articleSection: p.category, wordCount: strip(p.sections.map((s) => s.body).join(" ")).split(" ").length, inLanguage: "en-IN",
      },
      {
        "@type": "BreadcrumbList", "@id": `%SITE%/blog/${p.slug}#breadcrumb`, itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "%SITE%/" },
          { "@type": "ListItem", position: 2, name: "Blog", item: "%SITE%/blog" },
          { "@type": "ListItem", position: 3, name: p.title, item: `%SITE%/blog/${p.slug}` },
        ],
      },
    ],
  };
  const body = `
  <div class="readbar" aria-hidden="true"><div class="readbar__road"><span class="readbar__fill"></span>${flags}<span class="readbar__cab">${COVER_CAB}</span></div></div>
  <main id="main">
    <header class="post__hero">
      <div class="dz" data-doodles="sun,peak,compass,squig"></div>
      <div class="wrap post__heroin">
        <div class="post__intro">
          <nav class="crumbs" aria-label="Breadcrumb" data-up><a href="/">Home</a><span>/</span><a href="/blog">Blog</a><span>/</span><span>${esc(p.category)}</span></nav>
          <h1 class="post__title" data-up>${esc(p.title)}</h1>
          <p class="lead" data-up>${esc(p.excerpt)}</p>
          <p class="post__meta" data-up><span class="post__cat">${esc(p.category)}</span><span><b>${esc(p.author)}</b></span><span><time datetime="${p.dateISO}">${fmtDate(p.dateISO)}</time>${p.updatedDateISO && p.updatedDateISO !== p.dateISO ? ` · updated <time datetime="${p.updatedDateISO}">${fmtDate(p.updatedDateISO)}</time>` : ""}</span><span>${esc(p.readTime)}</span></p>
        </div>
        <figure class="post__cover" data-cover>
          <span class="tape" style="left:12%;top:-12px"></span><span class="tape" style="right:10%;top:-10px;rotate:9deg"></span>
          <span class="post__ph"><img src="${p.image}" alt="${esc(p.title)}" width="${p.imageWidth || 1600}" height="${p.imageHeight || 1000}" fetchpriority="high" decoding="async" /></span>
          <figcaption>${esc(p.category)} · ${fmtDate(p.dateISO)}</figcaption>
        </figure>
      </div>
    </header>
    <div class="post__body">
      <div class="wrap post__grid">
        <aside class="toc">
          <div class="toc__in">
            <p class="kicker">On this route</p>
            <ol>${toc(p)}</ol>
            <div class="toc__share">
              <a class="btn btn--sm btn--wa" href="https://wa.me/?text=${encodeURIComponent(p.title + " · ")}" data-share target="_blank" rel="noopener">Share</a>
              <button class="btn btn--sm btn--ghost" type="button" data-copy>Copy link</button>
            </div>
          </div>
        </aside>
        <article class="prose"><div class="reader-tools">
          <button type="button" data-reader aria-pressed="false">Focus reading</button>
          <button type="button" data-size="-1" aria-label="Decrease text size">A−</button>
          <button type="button" data-size="1" aria-label="Increase text size">A+</button>
        </div>${articleBody(p, known, answerBox(live?.answer) + guideTip(p.slug), extras(live))}
        </article>
      </div>
    </div>
    <section class="sec related torn" style="--bg:var(--paper-2)" aria-labelledby="rel-h">
      <div class="dz" data-doodles="pin,bag,chai,spark"></div>
      <div class="wrap">
        <div class="sec__head">
          <p class="kicker">Continue planning</p>
          <h2 class="h2 split" id="rel-h">Related <em>guides.</em></h2>
        </div>
        <div class="tgrid tgrid--3">${related.map((q, i) => card(q, i)).join("")}</div>
        <div class="related__foot"><a class="btn btn--ink magnetic" href="/blog">All ${posts.length} travel guides</a></div>
      </div>
    </section>
  </main>`;
  mkdirSync(resolve(out, p.slug), { recursive: true });
  writeFileSync(resolve(out, p.slug, "index.html"), page({
    title: p.metaTitle || p.title, desc: p.metaDescription || p.excerpt, data: "post", body,
    head: [
      `  <meta name="x-og-image" content="${ogImage(p)}" />`,
      `  <meta name="x-og-type" content="article" />`,
      `  <meta property="article:published_time" content="${p.dateISO}" />`,
      `  <meta property="article:modified_time" content="${p.updatedDateISO || p.dateISO}" />`,
      `  <meta property="article:section" content="${esc(p.category)}" />`,
      `  ${ldjson(schema)}`,
    ].join("\n"),
  }));
}

/* ---------- the journal ---------- */
const cats = [...new Set(posts.map((p) => p.category))].map((c) => [c, posts.filter((p) => p.category === c).length]).sort((a, b) => b[1] - a[1]);
const totalWords = posts.reduce((n, p) => n + strip(p.sections.map((s) => s.body).join(" ")).split(" ").length, 0);
const [lead, ...rest] = posts;
const indexSchema = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Blog", "@id": "%SITE%/blog#blog", name: "Uttarakhand Cab 24/7 travel blog", url: "%SITE%/blog", publisher: { "@id": "%SITE%/#business" }, inLanguage: "en-IN",
      blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `%SITE%/blog/${p.slug}`, datePublished: p.dateISO, image: `%SITE%${ogImage(p)}` })) },
    { "@type": "BreadcrumbList", "@id": "%SITE%/blog#breadcrumb", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "%SITE%/" },
      { "@type": "ListItem", position: 2, name: "Blog", item: "%SITE%/blog" } ] },
  ],
};
const index = `
  <main id="main">
    <section class="ph blogx__hero">
      <div class="dz" data-doodles="sun,peak,pin,squig,camera,compass"></div>
      <svg class="blogx__road" viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true"><path id="blog-road" d="M-40 360 C 220 300, 260 150, 520 190 S 880 360, 1060 230 S 1320 80, 1500 120"/><path class="blogx__dash" d="M-40 360 C 220 300, 260 150, 520 190 S 880 360, 1060 230 S 1320 80, 1500 120"/></svg>
      <span class="blogx__cab" aria-hidden="true">${COVER_CAB}</span>
      <div class="wrap ph__in">
        <h1 class="kicker" data-up>Travel Blogs &amp; Local Road Guides</h1>
        <p class="h1" data-h1>Notes from the <em>road.</em></p>
        <p class="lead" data-up>Honest, local guides from our Dehradun travel desk: when to go, how long the drive really takes, what a taxi costs, and where the road gets interesting.</p>
        <ul class="blogx__stats" data-up>
          <li><b data-count="${posts.length}">${posts.length}</b><span>guides</span></li>
          <li><b data-count="${Math.round(totalWords / 1000)}">${Math.round(totalWords / 1000)}</b><span>thousand words</span></li>
          <li><b data-count="${cats.length}">${cats.length}</b><span>topics</span></li>
        </ul>
      </div>
    </section>

    <section class="blogx__lead" aria-label="Latest guide">
      <div class="wrap">
        <a class="lead-card" href="/blog/${lead.slug}" data-cursor="Read" data-paper>
          <figure><span class="tape" style="left:8%;top:-12px"></span><img src="${lead.image}" alt="" width="${lead.imageWidth}" height="${lead.imageHeight}" fetchpriority="high" decoding="async" /></figure>
          <div class="lead-card__txt">
            <span class="tcard__stamp">Latest · ${esc(lead.category)}</span>
            <h2 class="lead-card__t">${esc(lead.title)}</h2>
            <p>${esc(lead.excerpt)}</p>
            <span class="tcard__meta"><time datetime="${lead.dateISO}">${fmtDate(lead.dateISO)}</time> · ${esc(lead.readTime)}</span>
            <span class="btn btn--ink">Read the guide</span>
          </div>
        </a>
      </div>
    </section>

    <section class="sec blogx" aria-labelledby="all-h">
      <div class="wrap">
        <div class="sec__head">
          <p class="kicker">The logbook</p>
          <h2 class="h2 split" id="all-h">Every route, <em>written down.</em></h2>
        </div>
        <div class="blogx__bar" data-bar>
          <div class="chips" role="group" aria-label="Filter by topic">
            <button class="chip is-on" type="button" data-filter="">All <i>${posts.length}</i></button>
            ${cats.map(([c, n]) => `<button class="chip" type="button" data-filter="${esc(c)}">${esc(c)} <i>${n}</i></button>`).join("")}
          </div>
          <label class="search"><span class="sr">Search guides</span><input type="search" placeholder="Search: Kedarnath, airport, fare…" data-search autocomplete="off" /></label>
        </div>
        <div class="tgrid" data-grid>${posts.map((p, i) => card(p, i)).join("")}</div>
        <p class="blogx__empty" data-empty hidden>No guide on that yet. <a href="https://wa.me/919258912169?text=${encodeURIComponent("Hi, I have a travel question:")}" target="_blank" rel="noopener">Ask us on WhatsApp</a>, we reply 24/7.</p>
      </div>
    </section>
  </main>`;
writeFileSync(resolve(out, "index.html"), page({
  title: "Travel Blogs & Guides | Uttarakhand Taxi Tips",
  desc: "Travel guides, taxi fare tips, and Uttarakhand road trip advice from local mountain cab experts. 2027 trip planning, taxi fare guidance, Uttarakhand routes and destination guides.",
  data: "blog", body: index, head: `  ${ldjson(indexSchema)}`,
}));

/* ---------- for the home page teaser ---------- */
writeFileSync(resolve(root, "src/blog/latest.gen.json"), JSON.stringify(posts.slice(0, 6).map(({ slug, title, excerpt, category, image, imageWidth, imageHeight, dateISO, readTime }) => ({ slug, title, excerpt, category, image, imageWidth, imageHeight, dateISO, readTime }))));
console.log(`blog: ${posts.length} posts, ${cats.length} topics`);

/* ---------- legal pages (same addresses as the old site) ---------- */
const docsDir = resolve(root, "content/pages");
const docs = existsSync(docsDir) ? readdirSync(docsDir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(resolve(docsDir, f), "utf8"))) : [];
for (const d of docs) {
  const others = docs.filter((o) => o.slug !== d.slug).map((o) => `<a class="chip" href="/${o.slug}">${esc(o.title)}</a>`).join("");
  const post = { title: d.title, sections: d.sections.map((s) => ({ heading: s.heading, body: md(s.markdown) })) };
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", "@id": `%SITE%/${d.slug}/#breadcrumb`, itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "%SITE%/" }, { "@type": "ListItem", position: 2, name: d.title, item: `%SITE%/${d.slug}` }] }] };
  const body = `
  <main id="main">
    <header class="post__hero doc__hero">
      <div class="dz" data-doodles="compass,pin,chai"></div>
      <div class="wrap doc__in">
        <nav class="crumbs" aria-label="Breadcrumb" data-up><a href="/">Home</a><span>/</span><span>Legal</span></nav>
        <h1 class="post__title" data-up>${esc(d.heading || d.title)}</h1>
        ${d.updated ? `<p class="post__meta" data-up><span class="post__cat">Last updated</span><span>${esc(d.updated)}</span></p>` : ""}
        ${d.intro ? `<div class="lead doc__intro" data-up>${md(d.intro)}</div>` : ""}
        <div class="doc__more" data-up>${others}</div>
      </div>
    </header>
    <div class="post__body">
      <div class="wrap post__grid">
        <aside class="toc"><div class="toc__in"><p class="kicker">Contents</p><ol>${toc(post)}</ol></div></aside>
        <article class="prose">${post.sections.map((s, i) => `
          <section class="prose__sec" id="s${i + 1}" data-mile><h2><span class="prose__n">${String(i + 1).padStart(2, "0")}</span>${esc(s.heading)}</h2>${s.body}</section>`).join("")}
          <aside class="ticket"><span class="ticket__stub" aria-hidden="true">Uttarakhand Cab 24/7 · Help desk</span><div class="ticket__body"><p class="kicker">Questions?</p><h2 class="ticket__h">Talk to a person, 24/7.</h2><p>Call or WhatsApp +91 92589 12169, or write to official.uttarakhandcab@gmail.com.</p><div class="ticket__btns"><a class="btn btn--wa" href="https://wa.me/919258912169" target="_blank" rel="noopener">WhatsApp us</a><a class="btn btn--ghost" href="tel:+919258912169">Call now</a></div></div></aside>
        </article>
      </div>
    </div>
  </main>`;
  rmSync(resolve(root, d.slug), { recursive: true, force: true });
  mkdirSync(resolve(root, d.slug), { recursive: true });
  writeFileSync(resolve(root, d.slug, "index.html"), page({ title: d.metaTitle || `${d.title} | Uttarakhand Cab 24/7`, desc: d.description, data: "doc", body, head: `  ${ldjson(schema)}` }));
}
console.log(`pages: ${docs.map((d) => "/" + d.slug + "/").join(" ")}`);
