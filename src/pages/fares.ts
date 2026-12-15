import { gsap, ScrollTrigger, $, $$, reduced, odometer } from "../core";
import { Flip } from "gsap/Flip";
gsap.registerPlugin(Flip);
import { directions } from "../tools/published";
import { ROUTES, wa, inr } from "../data";

type R = (typeof ROUTES)[number];
const VEH = ["Sedan", "Ertiga / SUV", "Innova Crysta"];

export default function fares() {
  /* ---------- receipt prints, then gets stamped ---------- */
  if (!reduced) {
    const tl = gsap.timeline({ delay: 1.1 });
    tl.from("[data-receipt-paper]", { clipPath: "inset(0% 0% 100% 0%)", duration: 1.6, ease: "steps(14)" })
      .from("[data-receipt-paper] li", { autoAlpha: 0, x: -10, stagger: 0.12, duration: 0.2 }, 0.3)
      .fromTo("[data-receipt-stamp]", { scale: 3, rotate: -40, autoAlpha: 0 }, { scale: 1, rotate: -14, autoAlpha: 1, duration: 0.35, ease: "power4.in" })
      .to("[data-receipt]", { x: 6, duration: 0.05, repeat: 5, yoyo: true }, "<0.33");
    gsap.to("[data-receipt]", { rotate: 4, y: 40, ease: "none", scrollTrigger: { trigger: ".ph--fares", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- finder ---------- */
  const from = $<HTMLSelectElement>("[data-from]"), to = $<HTMLSelectElement>("[data-to]");
  const out = $("[data-fare-out]"), name = $("[data-route-name]"), km = $("[data-km]"), time = $("[data-time]"), book = $<HTMLAnchorElement>("[data-book]");
  const path = $<SVGPathElement>("#fr-path"), car = $("[data-fcar]");
  const both: R[] = directions.map(p => [p.from, p.to, p.distance, p.duration, p.sedan, p.suv, p.innova]);
  const places = [...new Set(both.map((r) => r[0]))].sort();
  from.innerHTML = places.map((p) => `<option>${p}</option>`).join("");
  let veh = 0;
  const fillTo = (keep?: string) => {
    const opts = both.filter((r) => r[0] === from.value).map((r) => r[1]).sort();
    to.innerHTML = opts.map((p) => `<option>${p}</option>`).join("");
    if (keep && opts.includes(keep)) to.value = keep;
  };
  const maxKm = Math.max(...ROUTES.map((r) => r[2]));
  let carTw: gsap.core.Tween | null = null;
  const show = () => {
    const r = both.find((x) => x[0] === from.value && x[1] === to.value);
    if (!r) return;
    const fare = r[4 + veh] as number;
    name.textContent = `${r[0]} → ${r[1]}`;
    km.textContent = `${r[2]} km`;
    time.textContent = r[3];
    out.dataset.prefix = "₹";
    odometer(out, fare);
    book.href = wa(`Hi, I'd like to book ${r[0]} → ${r[1]} by ${VEH[veh]} (published fare ${inr(fare)}). Date: `);
    // the car drives a distance proportional to the route length
    const end = 0.12 + 0.86 * (r[2] / maxKm);
    carTw?.kill();
    carTw = gsap.to(car, { duration: reduced ? 0 : 1.4, ease: "power2.inOut", motionPath: { path, align: path, alignOrigin: [0.5, 0.6], autoRotate: true, start: 0, end } });
    gsap.fromTo(path, { drawSVG: "0%" }, { drawSVG: `0% ${end * 100}%`, duration: reduced ? 0 : 1.4, ease: "power2.inOut" });
  };
  from.value = "Dehradun"; fillTo("Mussoorie"); show();
  from.addEventListener("change", () => { fillTo(); show(); });
  to.addEventListener("change", show);
  $("[data-swap]").addEventListener("click", (e) => {
    const a = from.value, b = to.value;
    from.value = b; fillTo(a); show();
    gsap.fromTo(e.currentTarget as Element, { rotate: 0 }, { rotate: 180, duration: 0.5, ease: "back.out(2)" });
  });
  const vb = $$<HTMLButtonElement>("[data-veh] button");
  vb.forEach((b) => b.addEventListener("click", () => {
    veh = Number(b.dataset.v);
    vb.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    if (!reduced) gsap.fromTo($("img", b), { y: 0, rotate: 0 }, { keyframes: { y: [-14, 0], rotate: [-12, 0] }, duration: 0.5, ease: "power2.out" });
    show();
  }));

  /* ---------- all routes with filter chips ---------- */
  const chips = $("[data-chips]"), grid = $("[data-routes]");
  const origins = ["All", ...new Set(ROUTES.map((r) => r[0]))];
  chips.innerHTML = origins.map((o, i) => `<button class="chip" role="tab" aria-selected="${i === 0}" data-o="${o}">${o === "All" ? "All routes" : "From " + o}</button>`).join("");
  grid.innerHTML = ROUTES.map((r) => `
    <article class="rc" data-o="${r[0]}">
      <p class="rc__r"><b>${r[0]}</b><svg class="rc__road" viewBox="0 0 84 18" aria-hidden="true"><path class="rc__line" d="M3 11 H74"/><path class="rc__tip" d="M70 6l6 5-6 5"/><g class="rc__car"><rect x="-8" y="3" width="16" height="7" rx="2.5" fill="#fff" stroke="#16120e" stroke-width="1.6"/><rect x="-4" y="0" width="8" height="4" rx="1.4" fill="#ffb21a" stroke="#16120e" stroke-width="1.4"/><circle cx="-4.5" cy="10.5" r="2.2" fill="#16120e"/><circle cx="4.5" cy="10.5" r="2.2" fill="#16120e"/></g></svg><b>${r[1]}</b></p>
      <p class="rc__m">${r[2]} km · ${r[3]}</p>
      <dl><div><dt>Sedan</dt><dd data-v="${r[4]}">${inr(r[4])}</dd></div><div><dt>SUV</dt><dd data-v="${r[5]}">${inr(r[5])}</dd></div><div><dt>Crysta</dt><dd data-v="${r[6]}">${inr(r[6])}</dd></div></dl>
      <a href="${wa(`Hi, I'd like to book ${r[0]} → ${r[1]}. Date: `)}" target="_blank" rel="noopener" aria-label="Book ${r[0]} to ${r[1]} on WhatsApp">Book →</a>
    </article>`).join("");
  const cards = $$(".rc", grid);
  if (!reduced) routeMotion(grid, cards);
  $$<HTMLButtonElement>("button", chips).forEach((c) => c.addEventListener("click", () => {
    $$("button", chips).forEach((x) => x.setAttribute("aria-selected", String(x === c)));
    const o = c.dataset.o!;
    const state = Flip.getState(cards);
    cards.forEach((k) => k.classList.toggle("is-hid", o !== "All" && k.dataset.o !== o));
    Flip.from(state, { duration: reduced ? 0 : 0.7, ease: "power3.inOut", stagger: 0.015, absolute: true, onEnter: (els) => gsap.fromTo(els, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5 }), onLeave: (els) => gsap.to(els, { scale: 0.6, autoAlpha: 0, duration: 0.4 }), onComplete: () => ScrollTrigger.refresh() });
  }));
}

/* Route cards arrive like a rate card being dealt: the left column slides in from the left,
   the right column from the right, the middle drops in and flips down like a printed ticket.
   On landing the fares roll like a taxi meter and a tiny cab drives the route arrow. */
function routeMotion(grid: HTMLElement, cards: HTMLElement[]) {
  const driveCar = (c: HTMLElement) => {
    const car = $(".rc__car", c), line = $(".rc__line", c);
    gsap.timeline()
      .fromTo(line, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.inOut" }, 0)
      .fromTo(car, { x: 6, y: 0 }, { x: 64, duration: 0.8, ease: "power2.inOut" }, 0)
      .to(car, { y: -1.5, duration: 0.08, repeat: 7, yoyo: true, ease: "sine.inOut" }, 0);
  };
  const land = (c: HTMLElement, delay: number) => {
    gsap.delayedCall(delay + 0.45, () => {
      $$("dd", c).forEach((dd, k) => { dd.dataset.prefix = "₹"; gsap.delayedCall(k * 0.08, () => odometer(dd, Number(dd.dataset.v))); });
      driveCar(c);
    });
  };
  gsap.set(cards, { autoAlpha: 0 });
  ScrollTrigger.batch(cards, {
    start: "top 92%", once: true,
    onEnter: (batch) => {
      const els = batch as HTMLElement[];
      // which column is each card in? compare its left edge with the other visible cards
      const lefts = [...new Set(cards.filter((c) => !c.classList.contains("is-hid")).map((c) => c.offsetLeft))].sort((a, b) => a - b);
      const last = lefts.length - 1;
      els.forEach((c, i) => {
        const col = lefts.indexOf(c.offsetLeft), d = i * 0.09;
        const side = last > 0 && (col === 0 || col === last);
        const from = side
          ? { x: col === 0 ? -260 : 260, rotation: col === 0 ? -14 : 14, rotationY: col === 0 ? 50 : -50, y: 30, rotationX: 0 }
          : { y: -220, rotationX: -95, rotation: gsap.utils.random(-6, 6), x: 0, rotationY: 0 };
        gsap.fromTo(c, { ...from, autoAlpha: 0, transformPerspective: 900, transformOrigin: side ? (col === 0 ? "0% 50%" : "100% 50%") : "50% 0%" },
          { x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0, autoAlpha: 1, duration: 1.1, delay: d, ease: side ? "back.out(1.4)" : "bounce.out" });
        land(c, d);
      });
    },
  });
  // the whole rate card leans into fast scrolling, like paper in a draught
  const skew = gsap.quickTo(grid, "skewY", { duration: 0.6, ease: "power3" });
  let calm: gsap.core.Tween | null = null;
  ScrollTrigger.create({ trigger: grid, start: "top bottom", end: "bottom top", onUpdate: (s) => { skew(gsap.utils.clamp(-3, 3, s.getVelocity() / -450)); calm?.kill(); calm = gsap.delayedCall(0.12, () => skew(0)); } });
  // hover: the card tilts toward the pointer and the cab drives again
  cards.forEach((c) => {
    const rx = gsap.quickTo(c, "rotationX", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(c, "rotationY", { duration: 0.5, ease: "power3" });
    c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); rx(((e.clientY - r.top) / r.height - 0.5) * -12); ry(((e.clientX - r.left) / r.width - 0.5) * 14); });
    c.addEventListener("pointerenter", () => driveCar(c));
    c.addEventListener("pointerleave", () => { rx(0); ry(0); });
  });
}
