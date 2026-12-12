import { gsap, ScrollTrigger, $, $$, reduced, mobile } from "../core";

const CAB = `<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M8 40 Q8 30 18 28 L34 16 Q38 13 44 13 L78 13 Q84 13 88 18 L98 28 Q112 29 112 40 L112 46 L8 46 Z" fill="var(--c)" stroke="#16120e" stroke-width="3.5" stroke-linejoin="round"/><path d="M38 18 L50 18 L50 28 L28 28 Z M56 18 L76 18 Q80 18 82 21 L88 28 L56 28 Z" fill="#a9d6e5" stroke="#16120e" stroke-width="3"/><rect x="48" y="5" width="22" height="8" rx="2" fill="#ffb21a" stroke="#16120e" stroke-width="2.5"/><circle cx="32" cy="46" r="9" fill="#16120e"/><circle cx="32" cy="46" r="3.5" fill="#f4ebdc"/><circle cx="88" cy="46" r="9" fill="#16120e"/><circle cx="88" cy="46" r="3.5" fill="#f4ebdc"/></svg>`;
const COLORS = ["#fff", "#ffb21a", "#f2661b", "#a9d6e5", "#cfe3c4", "#f6c9b8", "#fff"];

export default function about() {
  /* ---------- one cab becomes a fleet ---------- */
  const host = $("[data-ah-fleet]"), count = $("[data-ah-count] b");
  const N = mobile() ? 24 : 48;
  host.innerHTML = Array.from({ length: N }, (_, i) => `<i class="ahc" style="--c:${COLORS[i % COLORS.length]}">${CAB}</i>`).join("");
  const cabs = $$(".ahc", host);
  const W = () => host.clientWidth, H = () => host.clientHeight;
  // a grid of target positions, shuffled so they pop in all over
  const cols = mobile() ? 4 : 8, rows = Math.ceil(N / cols);
  const order = gsap.utils.shuffle(cabs.map((_, i) => i));
  const pos = (i: number) => {
    const c = i % cols, r = Math.floor(i / cols);
    return { x: ((c + 0.5) / cols) * W() - 50 + (r % 2 ? 22 : -22), y: ((r + 0.5) / rows) * H() - 25 };
  };
  cabs.forEach((el, i) => gsap.set(el, { x: W() / 2 - 50, y: H() * 0.72, scale: i === 0 ? 1.6 : 0, autoAlpha: i === 0 ? 1 : 0, rotate: 0 }));
  if (!reduced) {
    gsap.from(cabs[0], { x: -200, duration: 1.4, ease: "expo.out", delay: 0.9 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-ah]", start: "top top", end: () => `+=${innerHeight * 1.4}`, pin: true, scrub: 0.8, onUpdate: (s) => {
      const n = Math.max(1, Math.round(1 + s.progress * 9999));
      count.textContent = n.toLocaleString("en-IN");
      (count.nextSibling as Text).textContent = n === 1 ? " cab" : n >= 10000 ? "+ rides" : " rides";
    } } });
    tl.to(cabs[0], { scale: 1, duration: 0.2 }, 0);
    order.forEach((idx, k) => {
      const el = cabs[idx], p = pos(idx);
      if (idx === 0) { tl.to(el, { x: p.x, y: p.y, scale: 0.95, duration: 0.3, ease: "power2.inOut" }, 0.05); return; }
      // every other cab drives in along its lane like traffic, faces the way it is going, then brakes
      const row = Math.floor(idx / cols), fromLeft = row % 2 === 0, at = 0.1 + (k / N) * 0.75;
      const sc = gsap.utils.random(0.72, 1);
      tl.fromTo(el, { x: fromLeft ? -260 : W() + 160, y: p.y, scaleX: fromLeft ? sc : -sc, scaleY: sc, skewX: fromLeft ? -18 : 18, rotate: 0, autoAlpha: 1 },
        { x: p.x, skewX: 0, duration: 0.3, ease: "power3.out" }, at)
        .to(el, { rotate: fromLeft ? 4 : -4, duration: 0.05, ease: "power1.out" }, at + 0.22)
        .to(el, { rotate: gsap.utils.random(-3, 3), duration: 0.12, ease: "back.out(3)" }, at + 0.27);
    });
    tl.to(".ah__in", { autoAlpha: 0.15, scale: 0.94, duration: 0.4 }, 0.5);
    // little idle bounce once they've parked
    cabs.forEach((el, i) => gsap.to($("svg", el), { y: -3, duration: 0.3 + (i % 5) * 0.05, repeat: -1, yoyo: true, ease: "sine.inOut" }));
  } else {
    cabs.forEach((el, i) => gsap.set(el, { ...pos(i), scale: 0.8, autoAlpha: 0.3 }));
  }

  /* ---------- horizontal milestones road ---------- */
  const tl = $("[data-tl]"), track = $("[data-tl-track]"), road = $$("[data-tl-road] path");
  const miles = $$(".mile", track);
  if (!reduced && !mobile()) {
    const dist = () => track.scrollWidth - innerWidth;
    const h = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: tl, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true } });
    gsap.fromTo(road, { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", scrollTrigger: { trigger: tl, start: "top top", end: () => `+=${dist()}`, scrub: 1 } });
    miles.forEach((m, i) => {
      gsap.from(m, { y: i % 2 ? -120 : 120, rotate: i % 2 ? 8 : -8, autoAlpha: 0, duration: 1, ease: "back.out(1.5)", scrollTrigger: { trigger: m, containerAnimation: h, start: "left 85%" } });
      const st = $(".stk", m);
      if (st) gsap.fromTo(st, { rotate: -30, scale: 0 }, { rotate: 12, scale: 1, ease: "elastic.out(1,0.5)", duration: 1.2, scrollTrigger: { trigger: m, containerAnimation: h, start: "left 70%" } });
    });
  } else if (!reduced) {
    // phones: the same road, turned vertical, drawn down the left edge with a cab driving it as you scroll
    track.classList.add("tl__track--v");
    document.fonts.ready.then(() => {
      const H = track.scrollHeight, NS = "http://www.w3.org/2000/svg";
      let d = "M23 0";
      for (let y = 0; y < H; y += 260) d += ` C 37 ${y + 80}, 9 ${y + 180}, 23 ${y + 260}`;
      const v = document.createElementNS(NS, "svg");
      v.setAttribute("class", "tl__vroad"); v.setAttribute("viewBox", `0 0 46 ${H}`); v.setAttribute("height", String(H)); v.setAttribute("aria-hidden", "true");
      v.innerHTML = `<path d="${d}" class="tl__asphalt" style="stroke-width:22"/><path d="${d}" class="tl__dash" style="stroke-width:2.5;stroke-dasharray:9 10" id="tl-vpath"/><g data-vcar><rect x="-8" y="-12" width="16" height="24" rx="6" fill="#fff" stroke="#16120e" stroke-width="2.5"/><rect x="-5" y="-7" width="10" height="5" rx="2" fill="#a9d6e5" stroke="#16120e" stroke-width="1.8"/><rect x="-8" y="3" width="16" height="3" fill="#f2661b"/></g>`;
      track.prepend(v);
      const vp = $<SVGPathElement>("#tl-vpath", v);
      const st = { trigger: track, start: "top 70%", end: "bottom 70%", scrub: 0.8 };
      gsap.fromTo($$("path", v), { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", scrollTrigger: st });
      gsap.to($("[data-vcar]", v), { motionPath: { path: vp, align: vp, alignOrigin: [0.5, 0.5], autoRotate: 90 }, ease: "none", scrollTrigger: st });
      ScrollTrigger.refresh();
    });
    miles.forEach((m, i) => {
      gsap.from(m, { x: i % 2 ? 90 : -90, rotate: i % 2 ? 6 : -6, autoAlpha: 0, duration: 1, ease: "back.out(1.4)", scrollTrigger: { trigger: m, start: "top 85%" } });
      const st = $(".stk", m);
      if (st) gsap.fromTo(st, { rotate: -30, scale: 0 }, { rotate: 12, scale: 1, ease: "elastic.out(1,0.5)", duration: 1.2, scrollTrigger: { trigger: m, start: "top 70%" } });
    });
  }

  /* ---------- area stickers wobble on hover ---------- */
  $$(".areas__chips .sticker").forEach((s) => s.addEventListener("pointerenter", () => { if (!reduced) gsap.fromTo(s, { rotate: 0 }, { keyframes: { rotate: [-8, 6, -3, 0], scale: [1.12, 1.12, 1, 1] }, duration: 0.7 }); }));
  ScrollTrigger.refresh();
}
