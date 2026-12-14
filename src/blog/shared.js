// Shared by the page generator (scripts/blog.mjs), the editor preview (/blog/write/)
// and the publish API (api/blog.js). Plain JS so Node, the browser and Vercel all run it as is.

export const AUTHOR = "Uttarakhand Cab 24/7 Travel Desk";
export const CATEGORIES = ["Travel Guide", "Route Guide", "Char Dham Yatra", "Taxi Info", "Airport Transfer", "Pricing Explained", "Tour Packages", "Local Sightseeing"];
export const WA_NUMBER = "919258912169";

export const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const strip = (html = "") => String(html).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const slugify = (s = "") => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const words = (post) => strip(post.sections.map((s) => s.heading + " " + s.body).join(" ")).split(" ").filter(Boolean).length;
export const readTime = (post) => Math.max(2, Math.round(words(post) / 220)) + " min read";

/** internal links keep the old site's slash-less addresses (every old page exists here at the same path) */
export function mapLink(href) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [path, hash] = href.split("#");
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return clean + (hash !== undefined ? "#" + hash : "");
}
export const relink = (html) => html.replace(/href="([^"]+)"/g, (_, h) => `href="${esc(mapLink(h.replace(/&amp;/g, "&").replace(/^https:\/\/(www\.)?uttarakhand\.cab(?=\/|$)/, "") || "/"))}"`);

/**
 * Tiny, safe Markdown for the editor: everything is escaped first, then only these come back:
 * ## / ### headings, **bold**, *italic*, [text](link), - and 1. lists, | tables |, blank-line paragraphs.
 */
export function md(src = "") {
  const inline = (t) => esc(t)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
      const u = url.replace(/&amp;/g, "&");
      if (!/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(u)) return text;
      const ext = /^https?:\/\//i.test(u);
      return `<a href="${esc(u)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
    });
  const out = [];
  for (const block of String(src).replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((l) => l.trim());
    if (!lines.length) continue;
    const h = lines[0].match(/^#{2,3}\s+(.+)/);
    if (h) { out.push(`<h3>${inline(h[1])}</h3>`); lines.shift(); if (!lines.length) continue; }
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`);
    else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) out.push(`<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`);
    else if (lines.length > 1 && lines.every((l) => /^\s*\|.*\|\s*$/.test(l))) {
      const rows = lines.filter((l) => !/^\s*\|[\s:|-]+\|\s*$/.test(l)).map((l) => l.trim().slice(1, -1).split("|").map((c) => inline(c.trim())));
      const [head, ...body] = rows;
      out.push(`<table><thead><tr>${head.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    } else out.push(`<p>${lines.map(inline).join("<br>")}</p>`);
  }
  return out.join("");
}

const fmtDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export { fmtDate };

/** the readable article (shared by the static page and the editor's live preview) */
export function articleBody(post, known, before = "", between = "") {
  const secs = post.sections.map((s, i) => `
      <section class="prose__sec" id="${"s" + (i + 1)}" data-mile>
        <h2><span class="prose__n">${String(i + 1).padStart(2, "0")}</span>${esc(s.heading)}</h2>
        ${relink(s.body, known)}
      </section>`).join("");
  const msg = post.cta?.whatsappMessage || `Hi, I read "${post.title}" and want a cab quote.`;
  const cta = post.cta ? `
      <aside class="ticket" data-paper>
        <span class="ticket__stub" aria-hidden="true">Uttarakhand Cab 24/7 · Admit one</span>
        <div class="ticket__body">
          <p class="kicker">Ready when you are</p>
          <h2 class="ticket__h">${esc(post.cta.heading)}</h2>
          <p>${esc(strip(post.cta.body))}</p>
          <div class="ticket__btns">
            <a class="btn btn--wa magnetic" href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-cursor="Chat">Get a quote on WhatsApp</a>
            <a class="btn btn--ghost" href="/fares">See fixed fares</a>
          </div>
        </div>
        <span class="ticket__stamp" data-slap aria-hidden="true">24/7</span>
      </aside>` : "";
  return before + secs + between + cta;
}

export function toc(post) {
  return post.sections.map((s, i) => `<li><a href="#s${i + 1}" data-toc="s${i + 1}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(s.heading)}</a></li>`).join("");
}

/** a post card for the index, related posts and the home page */
export function card(post, i = 0, eager = false) {
  return `<a class="tcard" href="/blog/${post.slug}" data-cat="${esc(post.category)}" data-q="${esc((post.title + " " + post.excerpt + " " + post.category).toLowerCase())}" style="--r:${[-1.6, 1.2, -0.8, 1.8, -1.2, 0.9][i % 6]}deg" data-cursor="Read">
  <figure class="tcard__img"><img src="${post.image}" alt="" width="${post.imageWidth || 1600}" height="${post.imageHeight || 1000}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" /></figure>
  <div class="tcard__body">
    <span class="tcard__stamp">${esc(post.category)}</span>
    <h3 class="tcard__t">${esc(post.title)}</h3>
    <p class="tcard__x">${esc(post.excerpt)}</p>
    <span class="tcard__meta"><time datetime="${post.dateISO}">${fmtDate(post.dateISO)}</time> · ${esc(post.readTime)}</span>
  </div>
  <span class="tcard__go" aria-hidden="true">→</span>
</a>`;
}
