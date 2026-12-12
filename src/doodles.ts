/**
 * Ink travel doodles for the margins. <div class="dz" data-doodles="peak,pine,heli"></div> inside a position:relative section.
 * Seeded placement along the left/right edges, they pop in when seen, float while visible,
 * drift with scroll, and the googly eyes follow the pointer.
 */
import { gsap, ScrollTrigger, $$, reduced, finePointer } from "./core";

const K = "#16120E";
const S = `stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
export const DOODLES: Record<string, [string, number]> = {
  peak: [`<svg viewBox="0 0 90 60"><path d="M4 56 32 12l12 18 10-12 32 38z" fill="#A9D6E5" ${S}/><path d="M24 25l8-13 8 12-5 4-4-4-3 4z" fill="#fff" ${S}/></svg>`, 84],
  pine: [`<svg viewBox="0 0 40 70"><path d="M20 4 6 30h8L4 48h12v16h8V48h12L26 30h8z" fill="#2F6B4F" ${S}/></svg>`, 40],
  sun: [`<svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="14" fill="#FFB21A" ${S}/><path d="M35 6v9M35 55v9M6 35h9M55 35h9M14 14l6 6M50 50l6 6M14 56l6-6M50 20l6-6" fill="none" ${S}/></svg>`, 62],
  cloud: [`<svg viewBox="0 0 80 44"><path d="M18 40h44c8 0 14-6 14-13s-6-12-13-12c-2-7-9-12-17-12-9 0-15 6-17 13-9 0-17 5-17 12s6 12 6 12z" fill="#fff" ${S}/></svg>`, 74],
  heli: [`<svg viewBox="0 0 96 56"><path d="M10 8h76M48 8v8" fill="none" ${S}/><path d="M24 20h34c10 0 18 8 18 16v2H34c-6 0-10-4-10-9z" fill="#fff" ${S}/><path d="M76 30h14l4-8" fill="none" ${S}/><path d="M50 22h14c4 0 8 4 9 9H50z" fill="#A9D6E5" ${S}/><path d="M30 46h40M38 38v8M62 38v8" fill="none" ${S}/><path d="M26 32h44" stroke="#D9432B" stroke-width="3"/></svg>`, 92],
  car: [`<svg viewBox="0 0 100 52"><path d="M8 36V28l10-4 12-14h34l14 14 14 3v9z" fill="#fff" ${S}/><path d="M34 13h12v11H24zM50 13h12l10 11H50z" fill="#A9D6E5" ${S}/><path d="M8 30h84" stroke="#F2661B" stroke-width="4"/><circle cx="28" cy="38" r="8" fill="${K}"/><circle cx="74" cy="38" r="8" fill="${K}"/><circle cx="28" cy="38" r="3" fill="#fff"/><circle cx="74" cy="38" r="3" fill="#fff"/></svg>`, 96],
  sign: [`<svg viewBox="0 0 60 80"><path d="M28 30v46" fill="none" ${S}/><path d="M6 8h44l8 10-8 10H6z" fill="#FFB21A" ${S}/><path d="M14 18h26" ${S}/></svg>`, 52],
  pin: [`<svg viewBox="0 0 44 60"><path d="M22 56C10 40 4 31 4 22a18 18 0 0 1 36 0c0 9-6 18-18 34z" fill="#D9432B" ${S}/><circle cx="22" cy="22" r="7" fill="#fff" ${S}/></svg>`, 40],
  temple: [`<svg viewBox="0 0 70 80"><path d="M35 4v8M30 12h10l6 16H24zM20 28h30l6 22H14zM8 50h54v26H8z" fill="#F4EBDC" ${S}/><path d="M28 76V60a7 7 0 0 1 14 0v16" fill="#F2661B" ${S}/><path d="M35 4l12 4-12 4" fill="#D9432B" ${S}/></svg>`, 64],
  chai: [`<svg viewBox="0 0 50 60"><path d="M8 22h34l-5 34H13z" fill="#C8693A" ${S}/><path d="M18 16c-3-4 3-6 0-10M28 16c-3-4 3-6 0-10" fill="none" ${S}/></svg>`, 44],
  compass: [`<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25" fill="#fff" ${S}/><path d="M30 10l6 20-6 20-6-20z" fill="#D9432B" ${S}/><path d="M30 30l6 0" stroke="none"/><circle cx="30" cy="30" r="3" fill="${K}"/></svg>`, 54],
  wheel: [`<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25" fill="none" ${S} stroke-width="5"/><circle cx="30" cy="30" r="6" fill="${K}"/><path d="M30 24V6M25 33 9 42M35 33l16 9" ${S} stroke-width="4"/></svg>`, 56],
  bird: [`<svg viewBox="0 0 60 26"><path d="M4 14c8-10 16-10 24 2 8-12 16-12 26-2" fill="none" ${S}/></svg>`, 46],
  squig: [`<svg viewBox="0 0 90 30"><path d="M3 15c8-12 14-12 18 0s10 12 18 0 14-12 18 0 10 12 18 0 10-12 12-6" fill="none" ${S}/></svg>`, 76],
  loop: [`<svg viewBox="0 0 110 60"><path d="M4 50c20 0 30-10 40-24 8-12 26-18 30-6 4 14-22 18-24 4-2-12 20-22 56-14" fill="none" ${S}/><path d="M98 4l10 7-11 5" fill="none" ${S}/></svg>`, 96],
  spark: [`<svg viewBox="0 0 48 48"><path d="M24 3c2 12 6 17 21 21-15 4-19 9-21 21-2-12-6-17-21-21 15-4 19-9 21-21z" fill="#FFB21A" ${S}/></svg>`, 40],
  heart: [`<svg viewBox="0 0 48 44"><path d="M24 40C8 29 3 20 4 13 5 6 11 3 16 3c4 0 7 2 8 5 1-3 4-5 8-5 5 0 11 3 12 10 1 7-4 16-20 27z" fill="#D9432B" ${S}/></svg>`, 38],
  eyes: [`<svg viewBox="0 0 84 44"><ellipse cx="22" cy="22" rx="18" ry="19" fill="#fff" ${S}/><ellipse cx="62" cy="22" rx="18" ry="19" fill="#fff" ${S}/><g class="pup"><circle cx="22" cy="24" r="8" fill="${K}"/><circle cx="62" cy="24" r="8" fill="${K}"/><circle cx="25" cy="21" r="2.4" fill="#fff"/><circle cx="65" cy="21" r="2.4" fill="#fff"/></g></svg>`, 70],
  flags: [`<svg viewBox="0 0 120 50"><path d="M4 8c38 22 74 22 112 0" fill="none" ${S} stroke-width="2"/><path d="M14 14l8 22 8-17z" fill="#D9432B" ${S} stroke-width="2"/><path d="M34 20l6 22 10-19z" fill="#FFB21A" ${S} stroke-width="2"/><path d="M56 23l4 22 11-20z" fill="#2F6B4F" ${S} stroke-width="2"/><path d="M78 21l3 22 11-21z" fill="#A9D6E5" ${S} stroke-width="2"/><path d="M98 16l2 22 11-22z" fill="#fff" ${S} stroke-width="2"/></svg>`, 110],
  bag: [`<svg viewBox="0 0 56 64"><rect x="6" y="16" width="44" height="44" rx="10" fill="#F2661B" ${S}/><path d="M18 16V8h20v8M6 34h44" fill="none" ${S}/><rect x="22" y="30" width="12" height="8" rx="2" fill="#FFB21A" ${S}/></svg>`, 48],
  camera: [`<svg viewBox="0 0 70 50"><rect x="4" y="12" width="62" height="34" rx="8" fill="#2F6B4F" ${S}/><path d="M22 12l5-8h16l5 8" fill="#fff" ${S}/><circle cx="35" cy="29" r="10" fill="#A9D6E5" ${S}/></svg>`, 60],
};

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function doodleSVG(name: string) { return DOODLES[name]?.[0] || ""; }

export function initDoodles() {
  const pupils: Element[] = [];
  $$("[data-doodles]").forEach((zone, zi) => {
    const list = zone.dataset.doodles!.split(",").map((s) => s.trim()).filter((s) => DOODLES[s]);
    // In narrow margins use the gap above each heading. Never drift across text.
    const narrow = matchMedia("(max-width: 760px)").matches;
    if (narrow) list.splice(2);
    const rand = rng(97 + zi * 131);
    const full = zone.hasAttribute("data-doodles-full");
    const items: HTMLElement[] = [];
    list.forEach((name, i) => {
      const left = (i + zi) % 2 === 0;
      const px = full ? 4 + rand() * 88 : left ? 1.5 + rand() * 6 : 91 + rand() * 6;
      const rows = Math.max(1, Math.ceil(list.length / 2) - 1);
      const py = full ? 6 + rand() * 84 : 8 + (Math.floor(i / 2) / rows) * 80 + rand() * 6;
      const d = document.createElement("i");
      d.className = "dd";
      d.setAttribute("aria-hidden", "true");
      d.innerHTML = DOODLES[name][0];
      const s = DOODLES[name][1] * (0.8 + rand() * 0.5);
      d.style.cssText = `left:${px.toFixed(1)}%;top:${Math.min(92, py).toFixed(1)}%;width:${s.toFixed(0)}px;--r:${(rand() * 36 - 18).toFixed(0)}deg;rotate:var(--r)`;
      if (narrow) {
        d.style.width = Math.min(43, s * .6) + "px";
        d.style.left = left ? "8%" : "auto";
        d.style.right = left ? "auto" : "8%";
        d.style.top = zone.closest(".ph, .bk") ? "89px" : "22px";
      }
      zone.append(d);
      items.push(d);
      const p = d.querySelector(".pup");
      if (p) pupils.push(p);
    });
    if (reduced) return;
    gsap.set(items, { scale: 0 });
    ScrollTrigger.create({ trigger: zone.parentElement!, start: "top 80%", once: true, onEnter: () => gsap.to(items, { scale: 1, duration: 0.8, ease: "back.out(2.6)", stagger: { each: 0.07, from: "random" } }) });
    const floats = items.map((it) => gsap.to(it, { y: `+=${narrow ? 4 : 8 + rand() * 14}`, rotate: `+=${rand() * 14 - 7}`, duration: 2 + rand() * 2.2, repeat: -1, yoyo: true, ease: "sine.inOut", delay: rand(), paused: true }));
    new IntersectionObserver(([e]) => floats.forEach((f) => (e.isIntersecting ? f.play() : f.pause()))).observe(zone.parentElement!);
    if (!narrow) gsap.fromTo(zone, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: zone.parentElement!, start: "top bottom", end: "bottom top", scrub: true } });
  });
  if (!pupils.length || !finePointer || reduced) return;
  addEventListener("pointermove", (e) => {
    pupils.forEach((p) => {
      const r = (p as SVGGElement).ownerSVGElement!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      gsap.to(p, { x: Math.cos(a) * 6, y: Math.sin(a) * 5, duration: 0.3, overwrite: true });
    });
  }, { passive: true });
}
