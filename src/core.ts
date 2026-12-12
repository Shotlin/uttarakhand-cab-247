import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";
import { createVeil } from "./loader";

gsap.registerPlugin(ScrollTrigger, SplitText, MotionPathPlugin, DrawSVGPlugin, CustomEase);
export { gsap, ScrollTrigger, SplitText };

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
export const root = document.documentElement;
export const reduced = root.classList.contains("reduced") || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
export const mobile = () => innerWidth < 760;
if (reduced) root.classList.add("reduced");
/** low-power devices keep every animation but skip the costliest decoration (live SVG filters, extra particles) */
const nav_ = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
export const lite = (nav_.hardwareConcurrency || 8) <= 4 || (nav_.deviceMemory || 8) <= 4 || !!nav_.connection?.saveData;
if (lite) root.classList.add("lite");

/** paper "stop-motion" ease: snaps in a few steps, like cut-outs moved by hand */
CustomEase.create("paper", "M0,0 C0.25,0.1 0.25,1 1,1");
export const STEP = "steps(6)";

/* ---------------- smooth scroll ---------------- */
ScrollTrigger.config({ ignoreMobileResize: true });
export const lenis = new Lenis({ lerp: 0.1, smoothWheel: !reduced, touchMultiplier: 1.3 });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    const el = document.querySelector(a.getAttribute("href")!);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el as HTMLElement, { offset: -90, duration: 1.4 });
  })
);

/* ---------------- loader + page transitions ---------------- */
const { openVeil, leaveTo } = createVeil(reduced, lite, () => lenis.start());
export { openVeil };
let lastDown = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("pointerdown", (e) => (lastDown = { x: e.clientX, y: e.clientY }), { passive: true });
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest?.("a") as HTMLAnchorElement | null;
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  if (a.target === "_blank" || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/^https?:/.test(url.protocol)) return;
  if (url.pathname === location.pathname) return;
  e.preventDefault();
  closeMenu();
  leaveTo(url.href, lastDown.x, lastDown.y);
});

/* ---------------- boiling sketch lines (stepped noise seed) ---------------- */
const boil = $$("[data-boil]");
if (boil.length && !reduced && !lite) {
  let s = 1, seen = 0, timer = 0;
  const tick = () => { s = (s % 6) + 1; boil.forEach((b) => b.setAttribute("seed", String(s))); };
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (seen += e.isIntersecting ? 1 : -1));
    seen = Math.max(0, seen);
    if (seen && !timer) timer = window.setInterval(tick, 160);
    if (!seen && timer) { clearInterval(timer); timer = 0; }
  });
  // observe lazily: doodles are injected after this runs
  requestAnimationFrame(() => setTimeout(() => $$(".dd, .panel__art .sketch").forEach((el) => io.observe(el)), 50));
}

/* ---------------- nav ---------------- */
const nav = $("[data-nav]");
const fab = $(".wa-fab");
let lastY = 0;
lenis.on("scroll", ({ scroll }: { scroll: number }) => {
  if (nav) nav.classList.toggle("is-hidden", scroll > lastY && scroll > 500 && !root.classList.contains("menu-open"));
  fab?.classList.toggle("is-on", scroll > 700);
  lastY = scroll;
});
const here = location.pathname;
$$<HTMLAnchorElement>(".nav__links a").forEach((a) => { const p = new URL(a.href).pathname; if (p !== "/" && here.startsWith(p)) a.classList.add("is-active"); });
const burger = $("[data-burger]");
function closeMenu() {
  if (!root.classList.contains("menu-open")) return;
  root.classList.remove("menu-open");
  burger?.setAttribute("aria-expanded", "false");
  $("[data-menu]")?.setAttribute("aria-hidden", "true");
  lenis.start();
}
burger?.addEventListener("click", () => {
  const open = root.classList.toggle("menu-open");
  burger.setAttribute("aria-expanded", String(open));
  $("[data-menu]").setAttribute("aria-hidden", String(!open));
  if (open) {
    lenis.stop();
    gsap.fromTo(".menu__links a", { yPercent: 120, rotate: 4, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, stagger: 0.05, duration: 0.9, ease: "expo.out", delay: 0.25 });
    gsap.fromTo(".menu__st", { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.8, ease: "back.out(3)", stagger: 0.1, delay: 0.45 });
  } else lenis.start();
});

/* ---------------- cursor: a cab that steers, plus tyre tracks ---------------- */
export function bindCursor(scope: ParentNode = document) {
  if (!finePointer || reduced) return;
  const cur = $(".cursor"), label = $(".cursor__label");
  $$("a, button, [data-cursor], label, summary", scope).forEach((el) => {
    if ((el as any)._c) return; (el as any)._c = 1;
    el.addEventListener("pointerenter", () => { const l = (el as HTMLElement).dataset.cursor; if (l) { label.textContent = l; cur.classList.add("is-label"); } else cur.classList.add("is-hover"); });
    el.addEventListener("pointerleave", () => cur.classList.remove("is-label", "is-hover"));
  });
  $$(".magnetic", scope).forEach((m) => {
    if ((m as any)._m) return; (m as any)._m = 1;
    const mx = gsap.quickTo(m, "x", { duration: 0.6, ease: "elastic.out(1,0.4)" }), my = gsap.quickTo(m, "y", { duration: 0.6, ease: "elastic.out(1,0.4)" });
    m.addEventListener("pointermove", (e) => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.3); my((e.clientY - r.top - r.height / 2) * 0.4); });
    m.addEventListener("pointerleave", () => { mx(0); my(0); });
  });
}
if (finePointer && !reduced) {
  root.classList.add("has-cursor");
  const car = $(".cursor__car"), ring = $(".cursor__ring");
  const cv = $<HTMLCanvasElement>(".tracks"), cx = cv.getContext("2d")!;
  const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
  fit(); addEventListener("resize", fit);
  let dirty = false;
  const st = { x: innerWidth / 2, y: innerHeight / 2, a: 0, tx: innerWidth / 2, ty: innerHeight / 2 };
  const prints: { x: number; y: number; a: number; t: number }[] = [];
  addEventListener("pointermove", (e) => { st.tx = e.clientX; st.ty = e.clientY; gsap.set(ring, { x: e.clientX, y: e.clientY }); }, { passive: true });
  let dist = 0;
  gsap.ticker.add(() => {
    const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
    if (d < 0.1 && !prints.length && !dirty) return; // idle: touch nothing
    st.x += dx * 0.22; st.y += dy * 0.22;
    if (d > 2) { const ta = Math.atan2(dy, dx) + Math.PI / 2; let da = ta - st.a; da = Math.atan2(Math.sin(da), Math.cos(da)); st.a += da * 0.2; }
    car.style.transform = `translate(${st.x}px,${st.y}px) rotate(${st.a}rad)`;
    dist += d * 0.22;
    if (dist > 14) { dist = 0; prints.push({ x: st.x, y: st.y, a: st.a, t: 1 }); if (prints.length > 60) prints.shift(); }
    cx.clearRect(0, 0, innerWidth, innerHeight);
    dirty = prints.length > 0;
    for (let i = prints.length - 1; i >= 0; i--) {
      const p = prints[i];
      p.t -= 0.012; if (p.t <= 0) { prints.splice(i, 1); continue; }
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = p.t * 0.28; cx.fillStyle = "#16120e";
      cx.fillRect(-9, 4, 4, 7); cx.fillRect(5, 4, 4, 7); cx.restore();
    }
  });
  bindCursor();
}

/* ---------------- touch devices: tilt for depth, a haptic tick on buttons ---------------- */
/** calls fn(x, y) in -0.5..0.5 from the phone's tilt, smoothed. Android only: iOS gates the sensor behind a permission prompt we do not want to show. */
export function onTilt(fn: (x: number, y: number) => void) {
  if (finePointer || reduced || typeof DeviceOrientationEvent === "undefined" || "requestPermission" in DeviceOrientationEvent) return;
  let base: [number, number] | null = null;
  addEventListener("deviceorientation", (e) => {
    if (e.beta == null || e.gamma == null) return;
    base ??= [e.beta, e.gamma];
    base[0] += (e.beta - base[0]) * 0.01; base[1] += (e.gamma - base[1]) * 0.01; // slowly re-centre on how the phone is held
    fn(gsap.utils.clamp(-0.5, 0.5, (e.gamma - base[1]) / 40), gsap.utils.clamp(-0.5, 0.5, (e.beta - base[0]) / 40));
  }, { passive: true });
}
if (!finePointer && "vibrate" in navigator) {
  document.addEventListener("click", (e) => { if ((e.target as Element).closest?.(".btn, .magnetic, button, [data-dcard]")) navigator.vibrate(8); }, { passive: true });
}

/* ---------------- photo sections: fade the paper grain while they fill the screen ---------------- */
{
  const clean = new Set<Element>();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? clean.add(e.target) : clean.delete(e.target)));
    document.documentElement.classList.toggle("is-clean", clean.size > 0);
  }, { rootMargin: "-30% 0px -30% 0px" });
  document.querySelectorAll("[data-clean]").forEach((el) => io.observe(el));
}

/* ---------------- text reveals ---------------- */
export function heroHeadline(delay = 0) {
  const h = $("[data-h1]");
  if (!h || reduced) return;
  const s = new SplitText(h, { type: "words,chars", wordsClass: "word", mask: "words" });
  gsap.from(s.words, { yPercent: 120, rotate: 6, duration: 1.3, ease: "expo.out", stagger: 0.07, delay });
  gsap.from($$("[data-up]"), { y: 30, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, delay: delay + 0.3 });
}
export function initSplits() {
  $$(".split").forEach((h) => {
    const s = new SplitText(h, { type: "words", wordsClass: "word", mask: "words" });
    if (reduced) return;
    gsap.from(s.words, { yPercent: 120, rotate: 5, duration: 1.2, ease: "expo.out", stagger: 0.055, scrollTrigger: { trigger: h, start: "top 88%" } });
  });
  // hand-drawn highlighter strokes under key words
  $$(".hl").forEach((el) => {
    if (!el.querySelector("svg")) el.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M4 18 C 50 8, 120 26, 196 12" /></svg>`);
    const p = $("path", el);
    if (reduced) return;
    gsap.fromTo(p, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9, ease: "power2.inOut", scrollTrigger: { trigger: el, start: "top 85%" }, delay: 0.5 });
  });
  $$(".circled").forEach((el) => {
    if (!el.querySelector("svg")) el.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true"><path d="M150 8 C 60 -4, 6 20, 10 44 C 14 72, 120 80, 180 58 C 210 44, 196 10, 120 10" /></svg>`);
    const p = $("path", el);
    if (reduced) return;
    gsap.fromTo(p, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.1, ease: "power2.inOut", scrollTrigger: { trigger: el, start: "top 85%" }, delay: 0.6 });
  });
}

/* ---------------- generic reveals ---------------- */
export function onceVisible(el: Element, fn: () => void, margin = "0px 0px -12% 0px") {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); fn(); } }), { rootMargin: margin });
  io.observe(el);
}
/** stickers slap onto the page: overshoot, squash, settle */
export function slap(el: Element, delay = 0) {
  const r = parseFloat(getComputedStyle(el).getPropertyValue("--rot")) || gsap.utils.random(-10, 10);
  // motion blur only on small stickers: blurring a big card every frame costs more than it shows
  const blur = !lite && (el as HTMLElement).offsetWidth < 240;
  return gsap.timeline({ delay })
    .fromTo(el, { scale: 2.2, rotate: r + gsap.utils.random(-30, 30), autoAlpha: 0, ...(blur ? { filter: "blur(6px)" } : {}) }, { scale: 0.92, rotate: r, autoAlpha: 1, ...(blur ? { filter: "blur(0px)", clearProps: "filter" } : {}), duration: 0.28, ease: "power4.in" })
    .to(el, { scaleX: 1.08, scaleY: 0.9, duration: 0.08, ease: "power1.out" })
    .to(el, { scale: 1, duration: 0.6, ease: "elastic.out(1.1,0.4)" });
}
export function initReveals(scope: ParentNode = document) {
  $$("[data-slap]", scope).forEach((el, i) => { if (reduced) return; gsap.set(el, { autoAlpha: 0 }); onceVisible(el, () => slap(el, Number((el as HTMLElement).dataset.slap || 0) || (i % 4) * 0.08)); });
  $$("[data-rise]", scope).forEach((el) => { if (reduced) return; gsap.from(el, { y: 60, autoAlpha: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } }); });
  $$("[data-stagger]", scope).forEach((el) => { if (reduced) return; gsap.from(el.children, { y: 70, rotate: () => gsap.utils.random(-6, 6), autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 85%" } }); });
  $$("[data-paper]", scope).forEach((el) => { if (reduced) return; gsap.from(el, { y: 80, rotate: gsap.utils.random(-8, 8), autoAlpha: 0, duration: 0.9, ease: "steps(7)", scrollTrigger: { trigger: el, start: "top 88%" } }); });
  $$("[data-wipe]", scope).forEach((el) => { if (reduced) return; gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0% round 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 85%" } }); });
  $$("[data-speed]", scope).forEach((el) => { if (reduced) return; const s = Number(el.dataset.speed); gsap.fromTo(el, { yPercent: -s * 50 }, { yPercent: s * 50, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }); });
  $$("[data-swing]", scope).forEach((el) => {
    if (reduced) return;
    el.addEventListener("pointerenter", () => gsap.fromTo(el, { rotate: 0 }, { keyframes: { rotate: [7, -5, 3, -1.5, 0] }, duration: 1.4, ease: "none" }));
  });
}

/** drag-and-throw anything with [data-drag] inside its parent */
export async function initDrag(scope: ParentNode = document) {
  const els = $$("[data-drag]", scope);
  if (!els.length) return;
  // drag-and-throw physics only downloads on pages that have something to throw
  const [{ Draggable }, { InertiaPlugin }] = await Promise.all([import("gsap/Draggable"), import("gsap/InertiaPlugin")]);
  gsap.registerPlugin(Draggable, InertiaPlugin);
  els.forEach((el) => {
    const b = (el as HTMLElement).dataset.drag === "page" ? document.body : el.closest("[data-drag-zone]") || el.parentElement!;
    Draggable.create(el, {
      bounds: b, inertia: true, edgeResistance: 0.7, zIndexBoost: true,
      onPress() { gsap.to(this.target, { scale: 1.08, rotate: "+=4", duration: 0.25, ease: "power2.out" }); },
      onRelease() { gsap.to(this.target, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.4)" }); },
    });
  });
}

/* ---------------- numbers ---------------- */
/** rolling odometer digits: <span data-odo="40000" data-prefix="₹"> */
export function odometer(el: HTMLElement, value?: number) {
  const v = value ?? Number(el.dataset.odo);
  const str = (el.dataset.prefix || "") + v.toLocaleString("en-IN") + (el.dataset.suffix || "");
  el.setAttribute("aria-label", str);
  el.innerHTML = "";
  el.classList.add("odo");
  [...str].forEach((ch, i) => {
    const d = document.createElement("span");
    if (/\d/.test(ch)) {
      d.className = "odo__d";
      d.innerHTML = `<span class="odo__r">${"0123456789".split("").map((n) => `<span>${n}</span>`).join("")}</span>`;
      el.append(d);
      gsap.fromTo(d.firstElementChild, { yPercent: 0 }, { yPercent: -Number(ch) * 10, duration: reduced ? 0 : 1.4 + i * 0.12, ease: "power3.inOut" });
    } else { d.className = "odo__s"; d.textContent = ch; el.append(d); }
  });
}
export function initNumbers(scope: ParentNode = document) {
  $$("[data-odo]", scope).forEach((el) => { el.style.minHeight = "1em"; onceVisible(el, () => odometer(el)); });
  $$("[data-count]", scope).forEach((el) => {
    const end = Number(el.dataset.count), dec = Number(el.dataset.dec || 0);
    onceVisible(el, () => { const o = { v: 0 }; gsap.to(o, { v: end, duration: reduced ? 0 : 2, ease: "power3.out", onUpdate: () => (el.textContent = o.v.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec })) }); });
  });
}

/* ---------------- marquee (speeds up and flips with scroll) ---------------- */
export function marquee(track: HTMLElement | null, speed = 60) {
  if (!track) return;
  [...track.children].forEach((n) => { const c = n.cloneNode(true) as HTMLElement; c.setAttribute("aria-hidden", "true"); track.append(c); });
  const w = () => track.scrollWidth / 2;
  const tw = gsap.to(track, { x: () => -w(), duration: () => w() / speed, ease: "none", repeat: -1, modifiers: { x: gsap.utils.unitize((x) => parseFloat(x) % w()) } });
  if (reduced) { tw.pause(); return; }
  let dir = 1;
  const ts = gsap.quickTo(tw, "timeScale", { duration: 0.5, ease: "power2.out" });
  const calm = gsap.delayedCall(0.25, () => ts(dir)).pause();
  ScrollTrigger.create({ trigger: track, start: "top bottom", end: "bottom top", onToggle: (s) => (s.isActive ? tw.resume() : tw.pause()),
    onUpdate: (s) => { dir = s.direction; ts(dir * (1 + Math.min(Math.abs(s.getVelocity()) / 600, 4))); calm.restart(true); } });
}

/* ---------------- night CTA: stars, beam, parallax ---------------- */
addEventListener("load", () => ScrollTrigger.refresh());
