import { gsap, $$, reduced } from "../core";
import STATUS from "../../content/data/road-status.json";

/*
 * Road status board. Same data and same honesty rules as the original page: entries come from
 * content/data/road-status.json (staff update status, note and lastChecked), and any report older than
 * three days is shown as "Verify before travel" instead of its stored status.
 */
type Entry = { key: string; routeName: string; from: string; to: string; status: "clear" | "caution" | "blocked"; note: string; lastChecked: string; videoUrl: string | null; photoUrl: string | null };
const FRESH_DAYS = 3;
const LABEL = { clear: "Clear", caution: "Caution", blocked: "Blocked", stale: "Verify before travel" } as const;
const fresh = (d: string) => { const age = Date.now() - new Date(d + "T00:00:00Z").getTime(); return age >= 0 && age <= FRESH_DAYS * 864e5; };
const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
// each card gets its own hand-drawn stretch of mountain road
const WAVES = ["M8 60 C 70 10, 120 90, 190 40 S 300 70, 352 24", "M8 30 C 80 80, 140 10, 210 52 S 310 20, 352 58", "M8 52 C 60 20, 130 70, 180 30 S 290 80, 352 36"];

export function mountRoads(host: HTMLElement) {
  const list = STATUS as Entry[];
  const counts = { clear: 0, caution: 0, blocked: 0, stale: 0 };
  const rows = list.map((r, i) => {
    const st = fresh(r.lastChecked) ? r.status : "stale";
    counts[st]++;
    const wa = `https://wa.me/919258912169?text=${encodeURIComponent(`Hi, what are the current road conditions on ${r.routeName}?`)}`;
    return `<article class="rcard rcard--${st}" style="--r:${[-1.2, 0.8, -0.5, 1.1][i % 4]}deg">
      <svg class="rcard__road" viewBox="0 0 360 84" aria-hidden="true"><path class="rcard__base" d="${WAVES[i % 3]}"/><path class="rcard__line" d="${WAVES[i % 3]}"/></svg>
      <header class="rcard__h"><h3>${esc(r.routeName)}</h3><span class="rcard__st"><i></i>${LABEL[st]}</span></header>
      <p class="rcard__ft"><span>${esc(r.from)}</span><b aria-hidden="true">→</b><span>${esc(r.to)}</span></p>
      <p class="rcard__note">${esc(r.note)}</p>
      <p class="rcard__date">Last reported ${fmt(r.lastChecked)}${st === "stale" ? " · may be out of date" : ""}</p>
      <a class="rcard__ask" href="${wa}" target="_blank" rel="noopener">Ask a driver on this route →</a>
    </article>`;
  }).join("");
  host.innerHTML = `
  <div class="tool roads">
    <div class="tool__head"><p class="kicker">Last-reported route notes</p><h2 class="tool__h">Road status board</h2></div>
    <ul class="roads__sum">${(Object.keys(counts) as (keyof typeof counts)[]).filter((k) => counts[k]).map((k) => `<li class="roads__chip roads__chip--${k}"><b>${counts[k]}</b> ${LABEL[k]}</li>`).join("")}</ul>
    <div class="roads__grid">${rows}</div>
    <p class="tool__note">This is not a live feed. Reports older than ${FRESH_DAYS} days are marked "Verify before travel". For official landslide and road-block alerts call the State Emergency Operations Centre on <a href="tel:1070"><b>1070</b></a> (toll-free).</p>
  </div>`;

  if (reduced) return;
  const cards = $$(".rcard", host);
  gsap.from(cards, { y: 60, rotate: (i) => (i % 2 ? 6 : -6), autoAlpha: 0, duration: 0.9, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: host, start: "top 80%" } });
  cards.forEach((c) => gsap.from($$(".rcard__base, .rcard__line", c), { drawSVG: "0%", duration: 1.4, ease: "power2.inOut", scrollTrigger: { trigger: c, start: "top 88%" } }));
}
