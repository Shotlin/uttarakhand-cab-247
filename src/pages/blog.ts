import "./blog.css";
import { Flip } from "gsap/Flip";
import { gsap, $, $$, reduced, ScrollTrigger, lenis } from "../core";

gsap.registerPlugin(Flip);

/** the journal: a cab drives the hero road, cards deal in, topics and search reshuffle them */
export default function blog() {
  const grid = $("[data-grid]");
  const cards = $$<HTMLAnchorElement>(".tcard", grid);
  const chips = $$<HTMLButtonElement>("[data-filter]");
  const search = $<HTMLInputElement>("[data-search]");
  const empty = $("[data-empty]");
  let topic = "";

  const apply = () => {
    const q = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const state = reduced ? null : Flip.getState(cards);
    let shown = 0;
    cards.forEach((c) => {
      const ok = (!topic || c.dataset.cat === topic) && q.every((w) => c.dataset.q!.includes(w));
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
    if (state) Flip.from(state, {
      duration: 0.7, ease: "expo.out", stagger: 0.015, absolute: true, scale: false,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 40, rotate: () => gsap.utils.random(-8, 8) }, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.7, ease: "back.out(1.4)", stagger: 0.03 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.8, duration: 0.3 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
    else ScrollTrigger.refresh();
  };

  chips.forEach((chip) => chip.addEventListener("click", () => {
    topic = chip.dataset.filter || "";
    chips.forEach((c) => c.classList.toggle("is-on", c === chip));
    apply();
    const top = $("[data-bar]").getBoundingClientRect().top + scrollY - 110;
    if (scrollY > top + 40) lenis.scrollTo(top, { duration: 0.8 });
  }));
  let t = 0;
  search.addEventListener("input", () => { clearTimeout(t); t = window.setTimeout(apply, 140); });

  // a topic in the address (/blog#Char Dham Yatra) opens filtered
  const params = new URLSearchParams(location.search);
  const fromHash = params.get("category") || new URLSearchParams("topic=" + location.hash.slice(1)).get("topic");
  const pre = chips.find((c) => c.dataset.filter && c.dataset.filter === fromHash);
  if (pre) pre.click();
  const page = Number(params.get("page"));
  if (pre || (Number.isInteger(page) && page > 1)) {
    const matches = cards.filter(c => !c.hidden);
    const offset = pre ? 0 : 3;
    const pageIndex = Number.isInteger(page) && page > 1 ? page - 1 : 0;
    const last = Math.max(0, Math.ceil((matches.length - offset) / 12) - 1);
    const target = matches[offset + Math.min(last, pageIndex) * 12];
    if (target) document.fonts.ready.then(() => requestAnimationFrame(() =>
      lenis.scrollTo(target, { immediate: true, offset: -140 })));
  }

  // cards deal in like a hand of tickets as the grid scrolls into view
  if (!reduced) {
    ScrollTrigger.batch(cards, {
      start: "top 92%", once: true,
      onEnter: (els) => gsap.fromTo(els, { y: 90, rotate: () => gsap.utils.random(-9, 9), autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 1, ease: "expo.out", stagger: 0.07, clearProps: "transform" }),
    });
    // Cards remain readable if a search moves them above a scroll trigger.
  }

  // the hero road draws itself and the cab follows it; scrolling keeps it driving
  const road = $<SVGPathElement>("#blog-road"), cab = $(".blogx__cab"), dash = $(".blogx__dash");
  return () => {
    if (reduced || !road) return;
    gsap.fromTo([road, dash], { drawSVG: "0%" }, { drawSVG: "100%", duration: 2.2, ease: "power2.inOut" });
    const drive = { path: road, align: road, alignOrigin: [0.5, 0.75], autoRotate: true };
    gsap.fromTo(cab, { motionPath: { ...drive, start: 0, end: 0 } }, { motionPath: { ...drive, start: 0, end: 0.42 }, duration: 2.2, ease: "power2.inOut", autoAlpha: 1 });
    gsap.to(cab, {
      motionPath: { ...drive, start: 0.42, end: 1 }, ease: "none", immediateRender: false,
      scrollTrigger: { trigger: ".blogx__hero", start: "top top", end: "bottom top", scrub: 0.6 },
    });
  };
}
