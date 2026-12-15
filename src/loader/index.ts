import gsap from "gsap";
import { roadScene } from "./road";
import { smooth } from "./landscape";
import "./style.css";

const firstDriveMs = 550;
const continuationMs = 460;
const metresPerMs = .019;

const labels: Record<string, [string, string]> = {
  "/": ["Warming up the engine", "DEHRADUN"],
  "/fleet": ["Polishing the fleet", "GARAGE"],
  "/tours": ["Ringing the temple bells", "KEDARNATH"],
  "/fares": ["Printing fixed fares", "FARES"],
  "/stories": ["Developing the photos", "MEMORIES"],
  "/about": ["Rewinding to 2011", "SINCE 2011"],
  "/book": ["Keys in the ignition", "YOUR TRIP"],
};

function firstScreenReady() {
  const images = Array.from(document.images).filter(im =>
    im.loading !== "lazy" && !im.closest("[data-veil]") && im.getBoundingClientRect().top < innerHeight * 1.1);
  return new Promise<void>(resolve => {
    const timer = window.setTimeout(resolve, 2600);
    Promise.all(images.map(im => im.decode().catch(() => {}))).then(() => { clearTimeout(timer); resolve(); });
  });
}

// Storage can be disabled. Navigation still works without the cross-document handoff.
function takeProgress() {
  try {
    const p = Number(sessionStorage.getItem("uk-trip"));
    sessionStorage.removeItem("uk-trip");
    return p > 0 && p < 1 ? p : 0;
  } catch { return 0; }
}

export function createVeil(reduced: boolean, lite: boolean, unlock: () => void) {
  const veil = document.querySelector<HTMLElement>("[data-veil]");
  const carried = takeProgress();
  if (!veil || reduced) {
    veil?.classList.add("is-gone");
    return {
      openVeil: async (onReveal?: () => void) => { onReveal?.(); },
      leaveTo: (url: string) => { location.href = url; },
    };
  }

  const overlay = veil;
  const sheet = veil.querySelector<HTMLElement>(".veil__sheet")!;
  const camera = veil.querySelector<HTMLElement>(".veil__camera")!;
  const canvas = veil.querySelector<HTMLCanvasElement>("[data-veil-view]")!;
  const cab = veil.querySelector<SVGSVGElement>("[data-veil-car]")!;
  const label = veil.querySelector<HTMLElement>("[data-veil-label]")!;
  const digits = veil.querySelectorAll<HTMLElement>("[data-veil-odo] b");
  const ticks = veil.querySelectorAll<HTMLElement>(".veil__ticks i");
  const brand = veil.querySelector<HTMLElement>(".veil__brand")!;
  const meter = veil.querySelector<HTMLElement>(".veil__meter")!;
  let scene: ReturnType<typeof roadScene>;
  let progress = carried, distance = 0, stone = "", caption = "", ready = false, leaving = false;
  let animation: gsap.core.Animation | undefined;
  let reveal: (() => void) | undefined, finish: (() => void) | undefined;
  let watchdog: number;

  function paint(dt: number) {
    scene?.draw(progress, distance, dt, stone);
    const text = stone !== "DEHRADUN" || progress < .36 ? caption
      : progress < .75 ? "Into the mountains" : "Welcome to Uttarakhand";
    if (label.textContent !== text) {
      label.textContent = text;
      gsap.fromTo(label, { y: 5, opacity: 0 }, { y: 0, opacity: 1, duration: .23, overwrite: true });
    }
    // One extra zero on each reel lets 09 → 10 and 99 → 100 roll forwards.
    const value = 100 * progress, units = value % 10;
    const fraction = smooth(.28, 1, units % 1);
    const unit = Math.floor(units) + fraction;
    const tens = Math.floor(value / 10) % 10 + Math.max(0, unit - 9);
    const hundreds = value === 100 ? 1 : Math.max(0, tens - 9);
    const reels = [hundreds, tens, unit];
    digits.forEach((el, i) => { el.style.transform = `translateY(${-1.14 * reels[i]}em)`; });
    ticks.forEach((el, i) => { el.style.transform = `scaleX(${Math.min(1, Math.max(0, 2 * progress - i))})`; });
  }

  function hide() {
    clearTimeout(watchdog);
    removeEventListener("keydown", skip);
    removeEventListener("wheel", skipIntro);
    removeEventListener("touchstart", skipIntro);
    gsap.ticker.remove(drive);
    overlay.classList.add("is-gone");
    scene?.dispose();
    scene = undefined;
    finish?.();
    finish = undefined;
  }

  function arrive() {
    const exit = gsap.timeline({ onComplete: hide, defaults: { ease: "power3.inOut" } });
    animation = exit;
    exit.to(meter, { opacity: 0, yPercent: 55, duration: .32 }, .09)
      .to(brand, { opacity: 0, yPercent: -46, duration: .38 }, .06)
      .to(camera, { scale: 1.37, transformOrigin: "50% 44%", duration: .76 }, 0)
      .to(sheet, { yPercent: -110, y: -26, duration: .68 }, .16)
      .call(() => { reveal?.(); reveal = undefined; }, [], .46);
    if (carried) exit.timeScale(1.48);
  }

  function drive(_time: number, elapsed: number) {
    const dt = Math.min(elapsed, 72);
    if (progress === 1) {
      distance += dt * metresPerMs;
      scene?.draw(1, distance, dt, stone);
      return;
    }
    // A short continuation between pages. Reserve the final stretch for decoded page assets.
    const pace = carried || leaving ? continuationMs : firstDriveMs;
    const speed = ready ? 1 : 1 - .94 * smooth(.56, .8, progress);
    progress = Math.min(ready ? 1 : .87, progress + dt * speed / pace);
    distance += dt * metresPerMs * (.7 + .3 * speed);
    paint(dt);
    if (progress === 1) arrive();
  }

  function start(path: string, from: number) {
    progress = from;
    distance = from * continuationMs * metresPerMs;
    ready = false;
    overlay.classList.toggle("is-carried", !!from || leaving);
    overlay.classList.remove("is-gone");
    overlay.classList.add("is-running");
    [caption, stone] = labels[path] || ["On the road", "UTTARAKHAND"];
    label.textContent = caption;
    scene ??= roadScene(canvas, cab, lite);
    paint(0);
    gsap.ticker.add(drive);
  }

  function release() {
    animation?.kill();
    leaving = false;
    reveal?.();
    reveal = undefined;
    hide();
    unlock();
  }

  function skip(event: KeyboardEvent) {
    if (ready && (event.key === "Escape" || event.key === "Tab")) release();
  }

  // Enter search landing pages immediately. Keep the illustrated drive for
  // intentional page transitions and optional replays, never lock native scroll.
  if (carried || location.search.includes("intro=1")) {
    start(location.pathname, carried);
    addEventListener("wheel", skipIntro, { passive: true, once: true });
    addEventListener("touchstart", skipIntro, { passive: true, once: true });
  } else {
    overlay.classList.add("is-gone");
  }
  function skipIntro() { if (scene && !leaving) release(); }
  if (scene) addEventListener("keydown", skip);
  // If a page module or font fails to settle, never strand visitors behind the overlay.
  if (scene) watchdog = window.setTimeout(release, 1600);
  addEventListener("pageshow", event => { if (event.persisted) release(); });

  async function openVeil(onReveal?: () => void) {
    if (overlay.classList.contains("is-gone")) { onReveal?.(); return; }
    reveal = onReveal;
    await firstScreenReady();
    if (!scene) { release(); return; }
    return new Promise<void>(resolve => {
      finish = resolve;
      ready = true;
    });
  }

  function leaveTo(url: string, x: number, y: number) {
    if (leaving) return;
    leaving = true;
    clearTimeout(watchdog);
    animation?.kill();
    gsap.set([sheet, camera, brand, meter], { clearProps: "transform,opacity,transformOrigin" });
    start(new URL(url).pathname, 0);
    animation = gsap.fromTo(overlay, { clipPath: `circle(0% at ${x}px ${y}px)` }, {
      clipPath: `circle(150% at ${x}px ${y}px)`, duration: .27, ease: "expo.inOut",
      onComplete: () => {
        gsap.ticker.remove(drive);
        try { sessionStorage.setItem("uk-trip", String(progress)); } catch { /* private browsing */ }
        location.href = url;
      },
    });
    watchdog = window.setTimeout(release, 8000);
  }

  if (import.meta.env.DEV) {
    (window as Window & { __veil?: unknown }).__veil = {
      hold(p: number) {
        clearTimeout(watchdog);
        animation?.kill();
        gsap.set([sheet, camera, brand, meter], { clearProps: "transform,opacity,transformOrigin" });
        if (!scene) start(location.pathname, 0);
        gsap.ticker.remove(drive);
        progress = p;
        distance = firstDriveMs * metresPerMs * p;
        paint(200);
        gsap.set(label, { opacity: 1, y: 0, overwrite: true });
      },
      open: () => { ready = true; if (progress === 1) arrive(); gsap.ticker.add(drive); },
    };
  }

  return { openVeil, leaveTo };
}
