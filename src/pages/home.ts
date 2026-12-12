import { gsap, ScrollTrigger, $, $$, reduced, finePointer, mobile, lite, slap, odometer, heroHeadline, openVeil, lenis, onceVisible, onTilt } from "../core";
import { FLEET, DHAMS, PLACES, REVIEWS, inr, wa } from "../data";

const NS = "http://www.w3.org/2000/svg";
type Pt = [number, number];

/* ================= paper landscape generator ================= */
function rand(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function ridge(seed: number, base: number, amp: number, n: number, jag: number, leftDamp = true): Pt[] {
  const r = rand(seed);
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const x = -120 + (i / n) * 1840;
    const k = leftDamp ? 0.42 + 0.58 * smooth(250, 950, x) : 1;
    const wave = Math.sin(i * 0.9 + seed) * 0.35 + Math.sin(i * 0.37 + seed * 2) * 0.4;
    const peak = i % 2 === 0 ? 0.55 + r() * 0.45 : r() * jag;
    pts.push([x + (r() - 0.5) * 30, base - amp * k * Math.max(0.05, (peak + wave * 0.5 + 0.4) / 1.6)]);
  }
  return pts;
}
const poly = (pts: Pt[], bottom = 960) => `M-140 ${bottom} ` + pts.map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + ` L1760 ${bottom} Z`;
function soft(pts: Pt[], bottom = 960) {
  let d = `M-140 ${bottom} L${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const m: Pt = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
  }
  return d + ` L1760 ${bottom} Z`;
}
function snow(pts: Pt[], minY: number) {
  let d = "";
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    if (!(p[1] < a[1] && p[1] < b[1] && p[1] < minY)) continue;
    const t = 0.38;
    const L: Pt = [p[0] + (a[0] - p[0]) * t, p[1] + (a[1] - p[1]) * t];
    const R: Pt = [p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t];
    const m1: Pt = [L[0] + (R[0] - L[0]) * 0.3, Math.max(L[1], R[1]) - 10];
    const m2: Pt = [L[0] + (R[0] - L[0]) * 0.62, Math.max(L[1], R[1]) + 4];
    d += `M${L[0]} ${L[1]} L${p[0]} ${p[1]} L${R[0]} ${R[1]} L${m2[0]} ${m2[1]} L${m1[0]} ${m1[1]} Z `;
  }
  return d;
}
const yAt = (pts: Pt[], x: number) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const a = pts[i - 1], b = pts[i]; return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return pts[pts.length - 1][1]; };
function pines(pts: Pt[], seed: number, count: number, size: number, fill: string, from = -100, to = 1700) {
  const r = rand(seed);
  let s = "";
  for (let i = 0; i < count; i++) {
    const x = from + r() * (to - from), y = yAt(pts, x) + 6 + r() * 30, h = size * (0.7 + r() * 0.6), w = h * 0.42;
    s += `<path d="M${x} ${y - h} L${x - w * 0.6} ${y - h * 0.5} L${x - w * 0.3} ${y - h * 0.5} L${x - w} ${y} L${x + w} ${y} L${x + w * 0.3} ${y - h * 0.5} L${x + w * 0.6} ${y - h * 0.5}Z" fill="${fill}"/>`;
  }
  return s;
}

/* road: switchbacks that narrow as they climb (perspective), drawn as separate segments */
const ROAD_SEG = [
  "M1020 960 C 760 930, 400 905, 440 862",
  "M440 862 C 480 822, 1180 832, 1150 792",
  "M1150 792 C 1120 754, 650 772, 628 738",
  "M628 738 C 606 706, 1000 716, 986 692",
  "M986 692 C 972 672, 770 678, 770 660",
  "M770 660 C 770 645, 860 648, 884 638",
];
const ROAD = ROAD_SEG.map((s, i) => (i ? s.replace(/^M[\d.]+ [\d.]+ /, "") : s)).join(" ");
const ROAD_W = [46, 34, 24, 17, 12, 8];

function layerSVG(inner: string, cls = "") { return `<svg class="hl-svg ${cls}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`; }

function buildHero() {
  const host = $("[data-layers]");
  const far = ridge(3, 560, 330, 16, 0.5);
  const far2 = ridge(11, 610, 240, 18, 0.45);
  const mist = ridge(19, 655, 120, 12, 0.3);
  const hills = ridge(29, 700, 90, 10, 0.25, false);
  const near = ridge(41, 648, 40, 8, 0.15, false).map((p) => [p[0], p[1] + Math.abs(p[0] - 880) * 0.05] as Pt);
  const flagsY = 120;
  // paper-cut depth: each layer casts a crisp offset shadow onto the one behind (baked into the SVG, no CSS filters)
  const sh = (d: string, dy: number, op: number) => `<path d="${d}" transform="translate(0 ${-dy})" fill="#0b1d15" opacity="${op}"/>`;
  const layers = [
    { d: 0.06, html: layerSVG(`${sh(poly(far), 5, 0.08)}<path d="${poly(far)}" fill="#cfe5ec"/><path d="${snow(far, 470)}" fill="#fff"/>`) },
    { d: 0.12, html: layerSVG(`${sh(poly(far2), 7, 0.12)}<path d="${poly(far2)}" fill="#a3c8d6"/><path d="${snow(far2, 520)}" fill="#f6fbfd"/>`) },
    { d: 0.2, html: layerSVG(`${sh(soft(mist), 7, 0.12)}<path d="${soft(mist)}" fill="#7aa6b5"/>${pines(mist, 5, 26, 30, "#5d8c9c")}`) },
    { d: 0.32, html: layerSVG(`${sh(soft(hills), 9, 0.16)}<path d="${soft(hills)}" fill="#3f7d5e"/>${pines(hills, 9, 40, 46, "#2c6249")}`) },
    { d: 0.5, html: layerSVG(`${sh(soft(near), 10, 0.2)}<path d="${soft(near)}" fill="#1e4a38"/>${pines(near, 13, 24, 58, "#173a2c", -100, 360)}${pines(near, 17, 22, 58, "#173a2c", 1300, 1700)}
        ${ROAD_SEG.map((s, i) => `<path d="${s}" fill="none" stroke="#3b342c" stroke-width="${ROAD_W[i]}" stroke-linecap="round"/>`).join("")}
        ${ROAD_SEG.map((s, i) => `<path d="${s}" fill="none" stroke="#ffd36b" stroke-width="${Math.max(1, ROAD_W[i] / 12)}" stroke-dasharray="${ROAD_W[i] / 1.4} ${ROAD_W[i] / 1.1}" stroke-linecap="round"/>`).join("")}
`) + layerSVG(`<path id="hero-road" d="${ROAD}" fill="none" stroke="none"/>
        <g class="hero-goal" data-goal transform="translate(884 630)"><path d="M0 0V-46" stroke="#16120e" stroke-width="3"/><path d="M0-46l26 7-26 8z" fill="#d9432b" stroke="#16120e" stroke-width="2"/><text x="10" y="-52" class="hero-goal__t">Kedarnath</text></g>
        <g data-dust></g>
        <g data-hcar><g data-hcar-in>
          <path d="M-30 -2v-9l9-4 10-12h30l10 12 11 3v10z" fill="#fff" stroke="#16120e" stroke-width="3" stroke-linejoin="round"/>
          <path d="M-8 -25h10v9h-19zM5 -25h11l8 9H5z" fill="#a9d6e5" stroke="#16120e" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M-29 -7h59" stroke="#f2661b" stroke-width="3.5"/><rect x="-14" y="-33" width="26" height="7" rx="2" fill="#f2661b" stroke="#16120e" stroke-width="2"/>
          <circle cx="-17" cy="0" r="6.5" fill="#16120e"/><circle cx="17" cy="0" r="6.5" fill="#16120e"/><circle cx="-17" cy="0" r="2.4" fill="#fff"/><circle cx="17" cy="0" r="2.4" fill="#fff"/>
          <path d="M31 -8l26 -6v14z" fill="#ffd76a" opacity=".55"/>
        </g></g>`, "hl-dyn") },
    { d: 0.75, html: layerSVG(`<path d="M-140 960 L-140 750 C 40 710, 160 790, 300 820 C 360 835, 380 890, 420 960Z" fill="#000" opacity=".22"/><path d="M1760 960 L1760 690 C 1600 680, 1480 770, 1380 830 C 1320 860, 1300 910, 1290 960Z" fill="#000" opacity=".22"/><path d="M-140 960 L-140 760 C 40 720, 160 800, 300 830 C 360 845, 380 900, 420 960Z" fill="#132e22"/><path d="M1760 960 L1760 700 C 1600 690, 1480 780, 1380 840 C 1320 870, 1300 920, 1290 960Z" fill="#132e22"/>
        ${pines([[-140, 790], [300, 840], [420, 960]], 23, 6, 110, "#0e2219", -120, 260)}${pines([[1290, 900], [1500, 760], [1760, 700]], 29, 7, 120, "#0e2219", 1360, 1700)}
        <g data-flags><path d="M1080 ${flagsY} Q 1340 ${flagsY + 120} 1640 ${flagsY - 10}" fill="none" stroke="#16120e" stroke-width="2.5"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const t = (i + 0.5) / 10, x = (1 - t) * (1 - t) * 1080 + 2 * (1 - t) * t * 1340 + t * t * 1640, y = (1 - t) * (1 - t) * flagsY + 2 * (1 - t) * t * (flagsY + 120) + t * t * (flagsY - 10); const c = ["#d9432b", "#ffb21a", "#2f6b4f", "#a9d6e5", "#fff"][i % 5]; return `<path class="flag" d="M${x - 14} ${y} L${x + 14} ${y} L${x + 4} ${y + 40} Z" fill="${c}" stroke="#16120e" stroke-width="2"/>`; }).join("")}</g>`) },
  ];
  host.innerHTML = layers.map((l, i) => `<div class="hero__layer hero__layer--${i}" data-depth="${l.d}">${l.html}</div>`).join("");

  // paper clouds
  const clouds = $("[data-clouds]");
  const cl = [[50, 9, 170], [66, 22, 230], [88, 13, 150], [42, 27, 100], [93, 40, 120]];
  clouds.innerHTML = cl.map(([x, y, w]) => `<svg class="pcloud" style="left:${x}%;top:${y}%;width:${w}px" viewBox="0 0 120 56"><path class="pc-sh" transform="translate(0 6)" d="M14 46h88c9 0 14-6 14-12s-5-12-13-12c-2-9-10-16-20-16-8 0-14 4-17 10-3-3-7-4-11-4-9 0-15 6-16 13C10 25 4 30 4 37s4 9 10 9z"/><path d="M14 46h88c9 0 14-6 14-12s-5-12-13-12c-2-9-10-16-20-16-8 0-14 4-17 10-3-3-7-4-11-4-9 0-15 6-16 13C10 25 4 30 4 37s4 9 10 9z" fill="#fffaf1" stroke="#16120e" stroke-width="2.5"/></svg>`).join("");

  const road = $<SVGPathElement>("#hero-road");
  const len = road.getTotalLength();
  const car = $("[data-hcar]"), carIn = $("[data-hcar-in]"), dust = $("[data-dust]");
  let lastPuff = 0;
  const placeCar = (p: number) => {
    const l = Math.max(0.5, Math.min(len - 1, p * len));
    const a = road.getPointAtLength(l), b = road.getPointAtLength(Math.min(len, l + 3));
    const dx = b.x - a.x, dy = b.y - a.y, flip = dx < 0 ? -1 : 1;
    const ang = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
    const sc = 1.55 - p * 1.15;
    car.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) scale(${(sc * flip).toFixed(3)} ${sc.toFixed(3)}) rotate(${(ang * flip).toFixed(1)})`);
    if (!reduced && Math.abs(p - lastPuff) > 0.012) {
      lastPuff = p;
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", String(a.x - flip * 26 * sc)); c.setAttribute("cy", String(a.y - 2 * sc)); c.setAttribute("r", String(6 * sc)); c.setAttribute("fill", "#f4ebdc"); c.setAttribute("stroke", "#16120e"); c.setAttribute("stroke-width", "1.5");
      dust.append(c);
      gsap.to(c, { attr: { r: 14 * sc, cy: a.y - 16 * sc }, opacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => c.remove() });
    }
  };
  placeCar(0.02);
  // engine idle: the little car bobs while parked
  const idle = gsap.to(carIn, { y: -1.5, duration: 0.12, repeat: -1, yoyo: true, ease: "sine.inOut" });

  const stage = $("[data-stage]"), hero = $("[data-hero]");
  const layerEls = $$("[data-depth]", host);
  // pointer parallax
  if (!reduced) {
    const qs = layerEls.map((l) => [gsap.quickTo(l, "x", { duration: 1.2, ease: "power3" }), gsap.quickTo(l, "y", { duration: 1.2, ease: "power3" })]);
    const sun = $("[data-sun]");
    const sx = gsap.quickTo(sun, "x", { duration: 1.4, ease: "power3" });
    const look = (nx: number, ny: number) => { layerEls.forEach((l, i) => { const d = Number(l.dataset.depth); qs[i][0](-nx * d * 90); qs[i][1](-ny * d * 30); }); sx(-nx * 20); };
    if (finePointer) hero.addEventListener("pointermove", (e) => look(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
    else onTilt((x, y) => look(x * 1.3, y)); // phones: tilt the phone to look around the valley
  }
  if (reduced) { placeCar(0.98); return; }

  // flags flutter, clouds drift, sun rays spin
  gsap.to(".flag", { skewX: 12, rotate: 4, transformOrigin: "50% 0%", duration: 0.5, repeat: -1, yoyo: true, ease: "sine.inOut", stagger: { each: 0.08, repeat: -1, yoyo: true } });
  $$(".pcloud").forEach((c, i) => gsap.to(c, { x: i % 2 ? 90 : -90, duration: 9 + i * 2, repeat: -1, yoyo: true, ease: "sine.inOut" }));
  gsap.to("[data-sun] i", { rotate: 360, duration: 40, repeat: -1, ease: "none" });
  gsap.from(layerEls, { yPercent: (i) => 30 + i * 8, duration: 1.6, ease: "expo.out", stagger: 0.07, delay: 0.9 });
  gsap.from(".pcloud", { scale: 0, duration: 1, ease: "back.out(2)", stagger: 0.1, delay: 1.4 });
  heroLife(clouds, host);

  // the drive: pinned, scrubbed
  const prog = { p: 0.02 };
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: hero, start: "top top", end: () => "+=" + innerHeight * (mobile() ? 1.6 : 2.3), pin: true, scrub: 1, anticipatePin: 1,
      onUpdate: (s) => { s.isActive && s.getVelocity() !== 0 ? idle.pause() : idle.resume(); } },
  });
  tl.to(prog, { p: 0.995, duration: 1, onUpdate: () => placeCar(prog.p) }, 0)
    .to(stage, { scale: 1.22, transformOrigin: "55% 72%", duration: 1 }, 0)
    .to(layerEls, { yPercent: (i) => [2, 3, 5, 7, 9, 14][i], duration: 1 }, 0)
    .to("[data-sun]", { yPercent: -120, duration: 1 }, 0)
    .to("[data-copy1]", { yPercent: -40, autoAlpha: 0, duration: 0.28 }, 0.02)
    .to(".hero__hint", { autoAlpha: 0, duration: 0.08 }, 0)
    .to(".hero__stickers", { y: () => -innerHeight * 0.45, rotate: -6, autoAlpha: 0, duration: 0.3 }, 0.05)
    .fromTo("[data-copy2]", { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.25 }, 0.4)
    .fromTo("[data-goal]", { scale: 0, transformOrigin: "50% 100%" }, { scale: 1, duration: 0.12, ease: "back.out(3)" }, 0.86);
  $("[data-copy2]").removeAttribute("aria-hidden");
}

/* hero ambience: valley haze between the ridges, a shuttle helicopter heading for Kedarnath,
   a flock of birds riding the thermals, and snow blowing off the high peaks */
function heroLife(sky: HTMLElement, layersHost: HTMLElement) {
  // aerial perspective: two soft haze bands slide between the far ridges
  const haze = document.createElement("div");
  haze.className = "hero__haze"; haze.innerHTML = "<i></i><i></i>";
  layersHost.insertBefore(haze, layersHost.children[2] || null);
  // spindrift off the snow peaks
  const drift = document.createElement("canvas");
  drift.className = "hero__drift";
  layersHost.insertBefore(drift, layersHost.children[1] || null);
  const dx = drift.getContext("2d")!;
  let w = 0, h = 0;
  const fit = () => { const d = Math.min(devicePixelRatio, 2); w = drift.clientWidth; h = drift.clientHeight; drift.width = w * d; drift.height = h * d; dx.setTransform(d, 0, 0, d, 0, 0); };
  fit(); new ResizeObserver(fit).observe(drift);
  const parts = Array.from({ length: mobile() ? 40 : 90 }, () => ({ x: Math.random(), y: 0.18 + Math.random() * 0.2, v: 0.02 + Math.random() * 0.05, r: Math.random() * 1.6 + 0.4, a: Math.random() }));
  let on = true;
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(drift);
  gsap.ticker.add((t, dt) => {
    if (!on) return;
    dx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.x += p.v * dt / 1000; p.y += Math.sin(t * 2 + p.a * 9) * 0.0002; p.a += dt / 3000;
      if (p.x > 1.05 || p.a > 1) { p.x = Math.random() * 0.9; p.y = 0.18 + Math.random() * 0.2; p.a = 0; }
      dx.globalAlpha = Math.sin(p.a * Math.PI) * 0.8; dx.fillStyle = "#fff";
      dx.beginPath(); dx.arc(p.x * w, p.y * h, p.r, 0, 6.283); dx.fill();
    }
  });

  // the shuttle helicopter: crosses from the right, shrinking as it heads up the valley
  const heli = document.createElement("img");
  heli.src = "/img/gen/st-heli.webp"; heli.alt = ""; heli.className = "hero__heli";
  sky.append(heli);
  gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 3 })
    .fromTo(heli, { xPercent: 0, left: "104%", top: "14%", scale: 1, autoAlpha: 1 }, { left: "54%", top: "34%", scale: 0.3, duration: 11, ease: "sine.inOut" })
    .to(heli, { autoAlpha: 0, duration: 1.2 }, "-=1.4");
  gsap.to(heli, { y: -10, rotation: -4, duration: 1.1, repeat: -1, yoyo: true, ease: "sine.inOut" });

  // birds: each flaps on its own beat, the flock drifts across and loops
  const NS = "http://www.w3.org/2000/svg";
  const flock = document.createElementNS(NS, "svg");
  flock.setAttribute("viewBox", "0 0 220 90"); flock.setAttribute("class", "hero__birds");
  flock.innerHTML = [[20, 40], [60, 22], [95, 50], [130, 30], [175, 46], [150, 66]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path class="bird" d="M-12 0 Q-6 -8 0 0 Q6 -8 12 0" fill="none" stroke="#16120e" stroke-width="2.6" stroke-linecap="round"/></g>`).join("");
  sky.append(flock);
  $$(".bird", flock).forEach((b, i) => gsap.to(b, { scaleY: -0.6, transformOrigin: "50% 50%", duration: 0.28 + i * 0.03, repeat: -1, yoyo: true, ease: "sine.inOut" }));
  gsap.fromTo(flock, { left: "-18%", top: "26%" }, { left: "110%", top: "8%", duration: 26, repeat: -1, ease: "none" });
  gsap.to(flock, { y: 30, duration: 4, repeat: -1, yoyo: true, ease: "sine.inOut" });
}

/* ================= garage ================= */
function buildGarage() {
  const track = $("[data-garage-track]");
  const words: Record<string, string> = { sedan: "SEDAN", ertiga: "ERTIGA", crysta: "CRYSTA", tempo: "TEMPO", urbania: "URBANIA" };
  track.innerHTML = FLEET.map((v, i) => `
    <article class="bay" data-bay>
      <div class="bay__word" aria-hidden="true">${words[v.id]}</div>
      <div class="bay__light" aria-hidden="true"></div>
      <div class="bay__stage"><img class="bay__car" src="${v.img}" alt="${v.name} from the Uttarakhand Cab fleet" loading="${i < 2 ? "eager" : "lazy"}" /><div class="bay__floor"></div></div>
      <div class="bay__info">
        <span class="sticker bay__tag" style="--rot:${i % 2 ? 4 : -4}deg">${v.tag}</span>
        <h3 class="bay__name">${v.name}</h3>
        <p class="bay__model">${v.model}</p>
        <div class="bay__seats" aria-label="${v.pax}">${Array.from({ length: Math.min(v.seats, 12) }, () => "<i></i>").join("")}</div>
        <dl class="bay__specs"><div><dt>Seats</dt><dd>${v.pax}</dd></div><div><dt>Best for</dt><dd>${v.best}</dd></div></dl>
        <p class="bay__fare">${v.sample[1] ? `${v.sample[0]} <b data-fare="${v.sample[1]}" data-prefix="₹">${inr(v.sample[1])}</b>` : `${v.sample[0]} <b>quote on WhatsApp</b>`}</p>
        <a class="btn magnetic" href="${wa(`Hi, I'd like to book the ${v.name}.`)}" target="_blank" rel="noopener" data-cursor="Book">Book the ${v.name}</a>
      </div>
      <span class="bay__num" aria-hidden="true">0${i + 1}/05</span>
    </article>`).join("");

  const sec = $("[data-garage]");
  const bays = $$("[data-bay]", track);
  if (reduced) return;
  const dist = () => track.scrollWidth - innerWidth;
  gsap.set("[data-needle]", { rotate: -90, svgOrigin: "60 62" });
  const needle = gsap.quickTo("[data-needle]", "rotate", { duration: 0.4, ease: "power2.out" });
  const h = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
    onUpdate: (s) => { needle(-90 + s.progress * 180); gsap.set("[data-gauge-fill]", { drawSVG: `0% ${s.progress * 100}%` }); } } });
  gsap.set("[data-gauge-fill]", { drawSVG: "0%" });
  bays.forEach((b, i) => {
    const car = $(".bay__car", b), word = $(".bay__word", b), light = $(".bay__light", b), seats = $$(".bay__seats i", b), fare = $("[data-fare]", b);
    gsap.fromTo(word, { xPercent: 30 }, { xPercent: -30, ease: "none", scrollTrigger: { trigger: b, containerAnimation: h, start: "left right", end: "right left", scrub: true } });
    const enter = gsap.timeline({ paused: true })
      .fromTo(car, { xPercent: 70, skewX: -14, autoAlpha: 0, ...(lite ? {} : { filter: "blur(10px)" }) }, { xPercent: 0, skewX: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out", ...(lite ? {} : { filter: "blur(0px)", clearProps: "filter" }) })
      .to(car, { keyframes: { y: [0, 10, -4, 2, 0] }, duration: 0.7, ease: "none" }, 0.55)
      .fromTo(light, { autoAlpha: 0, rotate: -25 }, { autoAlpha: 1, rotate: 0, duration: 0.9, ease: "expo.out" }, 0.1)
      .fromTo(seats, { scale: 0 }, { scale: 1, stagger: 0.04, duration: 0.4, ease: "back.out(3)" }, 0.5)
      .add(() => { if (fare) odometer(fare, Number(fare.dataset.fare)); }, 0.6);
    if (i === 0) gsap.set(car, { autoAlpha: 0 });
    ScrollTrigger.create({ trigger: b, containerAnimation: i ? h : undefined, start: i ? "left 65%" : "top 60%", onEnter: () => enter.play(), onLeaveBack: () => enter.reverse() });
  });
}

/* ================= map ================= */
const proj = (lon: number, lat: number): Pt => [((lon - 77.4) / 3.8) * 1000, ((31.6 - lat) / 3.0) * 820];
function catmull(pts: Pt[], closed = false) {
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${p[1][0].toFixed(1)} ${p[1][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + "Z" : d;
}
const LABEL: Record<string, string> = { Yamunotri: "l", Gangotri: "t", Kedarnath: "b", Badrinath: "r", Mussoorie: "l", Dehradun: "l", Chopta: "b", Rishikesh: "r" };
function buildMap() {
  const host = $("[data-map-svg]");
  const outline = ([[77.75, 31.2], [78.4, 31.48], [79.0, 31.3], [79.5, 31.05], [80.1, 30.75], [80.6, 30.45], [81.05, 30.1], [80.9, 29.6], [80.4, 29.1], [80.1, 28.85], [79.6, 28.85], [79.0, 29.05], [78.5, 29.3], [78.2, 29.6], [77.9, 29.8], [77.6, 30.05], [77.7, 30.5]] as Pt[]).map((p) => proj(p[0], p[1]));
  const towns: [string, number, number, number][] = [["Dehradun", 78.03, 30.32, 0], ["Mussoorie", 78.06, 30.46, 0], ["Haridwar", 78.16, 29.95, 1], ["Rishikesh", 78.27, 30.09, 0], ["Yamunotri", 78.46, 31.0, 1], ["Gangotri", 78.94, 30.99, 1], ["Kedarnath", 79.07, 30.73, 1], ["Badrinath", 79.49, 30.74, 1], ["Auli", 79.57, 30.53, 0], ["Nainital", 79.46, 29.38, 0], ["Jim Corbett", 78.77, 29.53, 0], ["Chopta", 79.21, 30.48, 0]];
  const route = ([[78.16, 29.95], [78.03, 30.32], [78.21, 30.81], [78.46, 31.0], [78.4, 30.78], [78.6, 30.76], [78.94, 30.99], [78.62, 30.66], [78.5, 30.42], [78.9, 30.45], [79.0, 30.6], [79.07, 30.73], [79.04, 30.55], [79.21, 30.48], [79.4, 30.45], [79.56, 30.56], [79.49, 30.74], [79.3, 30.42], [78.98, 30.28], [78.6, 30.15], [78.27, 30.09], [78.16, 29.95]] as Pt[]).map((p) => proj(p[0], p[1]));
  const rivers = [
    [[78.94, 30.99], [78.75, 30.8], [78.44, 30.73], [78.45, 30.4], [78.6, 30.15]],
    [[79.49, 30.74], [79.56, 30.56], [79.33, 30.4], [78.98, 30.28], [78.6, 30.15], [78.3, 30.05], [78.16, 29.95], [78.0, 29.6]],
    [[78.46, 31.0], [78.2, 30.7], [77.95, 30.5], [77.7, 30.4]],
  ].map((r) => catmull((r as Pt[]).map((p) => proj(p[0], p[1]))));
  const icons = (() => { const r = rand(77); let s = ""; for (let i = 0; i < 20; i++) { const x = 380 + r() * 520, y = 60 + r() * 240; s += `<path d="M${x - 14} ${y + 10} L${x} ${y - 12} L${x + 14} ${y + 10}" class="map-peak"/>`; } for (let i = 0; i < 22; i++) { const x = 300 + r() * 600, y = 440 + r() * 250; s += `<path d="M${x} ${y - 14} L${x - 7} ${y + 4} L${x + 7} ${y + 4}Z" class="map-pine"/>`; } return s; })();
  host.innerHTML = `<svg viewBox="-20 -20 1040 860" class="map" role="img" aria-label="Sketch map of the Char Dham route across Uttarakhand">
    <path d="${catmull(outline, true)}" class="map-land" filter="url(#rough)"/>
    <path d="${catmull(outline, true)}" class="map-edge" filter="url(#boil)"/>
    <g opacity=".55">${icons}</g>
    ${rivers.map((d) => `<path d="${d}" class="map-river"/>`).join("")}
  </svg><svg viewBox="-20 -20 1040 860" class="map map--top" aria-hidden="true">
    <path d="${catmull(route)}" class="map-route-bg"/>
    <path d="${catmull(route)}" class="map-route" id="map-route"/>
    ${towns.map(([n, lo, la, big]) => { const [x, y] = proj(lo, la); const pos = LABEL[n] || "r"; const t = pos === "l" ? `x="${big ? -16 : -11}" y="6" text-anchor="end"` : pos === "b" ? `x="0" y="${big ? 38 : 30}" text-anchor="middle"` : pos === "t" ? `x="0" y="${big ? -20 : -14}" text-anchor="middle"` : `x="${big ? 16 : 11}" y="6"`; return `<g class="map-town ${big ? "is-dham" : ""}" data-town="${n}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="${big ? 11 : 6}"/><text ${t}>${n}</text></g>`; }).join("")}
    <g class="map-compass" transform="translate(905 700)"><circle r="40"/><path d="M0-30l8 30-8 30-8-30z"/><text y="-46" text-anchor="middle">N</text></g>
    <g data-mcar><rect x="-10" y="-16" width="20" height="32" rx="7" fill="#fff" stroke="#16120e" stroke-width="3"/><rect x="-6" y="-9" width="12" height="7" rx="2" fill="#a9d6e5" stroke="#16120e" stroke-width="2"/><rect x="-10" y="1" width="20" height="3.5" fill="#f2661b"/></g>
    <text x="-6" y="808" class="map-note">Delhi ↙ 213 km to Dehradun</text>
  </svg>`;

  const STOPS = [
    { n: "Haridwar", day: "Day 1", alt: "314 m", note: "Pickup from your hotel, station or Jolly Grant. Evening aarti at Har Ki Pauri if time allows." },
    { n: "Yamunotri", day: "Day 2–3", alt: "3,293 m", note: "Drive to Janki Chatti, then about 6 km on foot or by pony to the temple." },
    { n: "Gangotri", day: "Day 4–5", alt: "3,100 m", note: "Via Uttarkashi along the Bhagirathi. The road reaches the temple town." },
    { n: "Kedarnath", day: "Day 6–7", alt: "3,583 m", note: "Drop at Sonprayag. Trek from Gaurikund or fly from Phata, Sersi or Guptkashi." },
    { n: "Badrinath", day: "Day 8–9", alt: "3,133 m", note: "Over Chopta and Joshimath. Mana village is 3 km beyond." },
    { n: "Back to Haridwar", day: "Day 10", alt: "home", note: "Down the Alaknanda via Rudraprayag and Devprayag, the confluence of the Ganga." },
  ];
  const cards = $("[data-map-cards]");
  cards.innerHTML = STOPS.map((s, i) => `<article class="mcard" data-mcard style="--i:${i}"><span class="mcard__day">${s.day}</span><h3>${s.n}</h3><p class="mcard__alt">${s.alt === "home" ? "Back home" : "Altitude " + s.alt}</p><p>${s.note}</p></article>`).join("");
  const mcards = $$("[data-mcard]", cards);

  const path = $<SVGPathElement>("#map-route");
  const car = $("[data-mcar]");
  // find where each stop sits along the route
  const L = path.getTotalLength();
  const stopAt = ["Haridwar", "Yamunotri", "Gangotri", "Kedarnath", "Badrinath"].map((n) => {
    const t = towns.find((x) => x[0] === n)!; const [tx, ty] = proj(t[1], t[2]);
    let best = 0, bd = 1e9; for (let l = 0; l < L * 0.95; l += 4) { const p = path.getPointAtLength(l); const d = (p.x - tx) ** 2 + (p.y - ty) ** 2; if (d < bd && (n !== "Haridwar" || l < L * 0.2)) { bd = d; best = l; } } return best / L;
  });
  stopAt.push(0.995);
  let active = -1;
  const setActive = (i: number) => {
    if (i === active) return; active = i;
    mcards.forEach((c, k) => c.classList.toggle("is-on", k === i));
    gsap.fromTo(mcards[i], { rotate: gsap.utils.random(-8, 8), y: 40, scale: 0.9 }, { rotate: (i % 2 ? 2 : -2), y: 0, scale: 1, duration: 0.6, ease: "back.out(2)" });
    $$(".map-town").forEach((t) => t.classList.toggle("is-hit", STOPS.slice(0, i + 1).some((s) => s.n.includes(t.dataset.town!))));
  };
  setActive(0);
  gsap.set(car, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: 90, start: 0, end: 0.001 } });
  if (reduced) { gsap.set(path, { drawSVG: "100%" }); return; }
  gsap.set(path, { drawSVG: "0%" });
  const o = { p: 0 };
  gsap.timeline({ scrollTrigger: { trigger: "[data-map]", start: "top top", end: () => "+=" + innerHeight * 2.4, pin: ".mapsec__pin", scrub: 1, anticipatePin: 1 } })
    .to($("svg.map", host), { attr: { viewBox: "70 20 620 520" }, duration: 0.14, ease: "power2.inOut" }, 0.03)
    .to($("svg.map", host), { attr: { viewBox: "-20 -20 1040 860" }, duration: 0.12, ease: "power2.inOut" }, 0.84)
    .to(o, { p: 1, duration: 1, ease: "none", onUpdate: () => {
      gsap.set(path, { drawSVG: `0% ${o.p * 100}%` });
      gsap.set(car, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: 90, start: 0, end: Math.max(0.001, o.p) } });
      let i = 0; stopAt.forEach((s, k) => { if (o.p >= s - 0.01) i = k; }); setActive(i);
    } });
}

/* ================= char dham deck ================= */
function buildDeck() {
  const deck = $("[data-deck]");
  deck.innerHTML = DHAMS.map((d, i) => `
    <article class="dcard" data-dcard tabindex="0" style="--i:${i}">
      <div class="dcard__in">
        <div class="dcard__face dcard__front"><img src="${d.img}" width="597" height="597" alt="Paper-cut illustration of ${d.name} temple" loading="lazy" decoding="async" /><div class="dcard__label"><h3>${d.name}</h3><span>${d.alt.toLocaleString("en-IN")} m</span></div><span class="dcard__hint hand">flip ↻</span></div>
        <div class="dcard__face dcard__back">
          <span class="kicker">Dham ${i + 1} of 4</span>
          <h3>${d.name}</h3>
          <p class="dcard__alt"><b data-count="${d.alt}">${d.alt}</b> m above sea</p>
          <dl><div><dt>Devotion</dt><dd>${d.deity}</dd></div><div><dt>Getting there</dt><dd>${d.access}</dd></div><div><dt>Our drive</dt><dd>${d.from}</dd></div></dl>
          <a class="btn btn--sm" href="${wa(`Hi, I'm planning a ${d.name} trip. Please share a cab quote.`)}" target="_blank" rel="noopener">Ask about ${d.name}</a>
        </div>
      </div>
    </article>`).join("");
  const cards = $$("[data-dcard]", deck);
  cards.forEach((c) => {
    const inner = $(".dcard__in", c);
    let flipped = false;
    const flip = (v: boolean) => { if (v === flipped) return; flipped = v; gsap.to(inner, { rotateY: v ? 180 : 0, duration: reduced ? 0 : 0.9, ease: "back.out(1.4)" }); if (v) $$("[data-count]", c).forEach((n) => { const o = { v: 0 }, end = Number(n.dataset.count); gsap.to(o, { v: end, duration: 1.2, ease: "power3.out", onUpdate: () => (n.textContent = Math.round(o.v).toLocaleString("en-IN")) }); }); };
    if (finePointer) { c.addEventListener("pointerenter", () => flip(true)); c.addEventListener("pointerleave", () => flip(false)); }
    c.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) return; flip(!flipped); });
    c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(!flipped); } });
    if (finePointer && !reduced) {
      c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); gsap.to(c, { rotateX: -((e.clientY - r.top) / r.height - 0.5) * 12, rotateY: ((e.clientX - r.left) / r.width - 0.5) * 12, duration: 0.5 }); });
      c.addEventListener("pointerleave", () => gsap.to(c, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "elastic.out(1,0.5)" }));
    }
  });
  if (reduced) return;
  // deal: cards fly out of one stack
  gsap.from(cards, { x: (i) => (1.5 - i) * 260, y: 120, rotate: (i) => [-14, 8, -6, 12][i], scale: 0.85, duration: 1.2, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: deck, start: "top 75%" } });
  onceVisible(deck, () => gsap.to($$(".dcard__in", deck), { keyframes: { rotateY: [0, 28, 0] }, duration: 1, stagger: 0.15, delay: 1.4, ease: "power2.inOut" }), "0px 0px -30% 0px");
}

/* ================= postcards ================= */
function buildPostcards() {
  const host = $("[data-postcards]");
  host.innerHTML = PLACES.map((p, i) => `
    <a class="pcard" href="/fares/#finder" data-pcard style="--i:${i}">
      <div class="pcard__img"><img src="${p.img}" width="476" height="476" alt="Paper-cut postcard of ${p.name}" loading="lazy" decoding="async" /><img class="pcard__real" src="${p.photo}" alt="" loading="lazy" decoding="async" /></div>
      <div class="pcard__txt"><h3>${p.name}</h3><span>${p.tag}</span><b>from ${inr(p.from[1])}</b><small>${p.from[0]} → ${p.name}, sedan</small></div>
      <img class="pcard__st stk" src="${p.sticker}" alt="" loading="lazy" />
      <span class="pcard__stamp" aria-hidden="true">UK</span>
    </a>`).join("");
  const cards = $$("[data-pcard]", host);
  cards.forEach((c) => {
    const real = $(".pcard__real", c);
    c.addEventListener("pointerenter", (e) => { const r = c.getBoundingClientRect(); gsap.fromTo(real, { clipPath: `circle(0% at ${e.clientX - r.left}px ${e.clientY - r.top}px)` }, { clipPath: `circle(150% at ${e.clientX - r.left}px ${e.clientY - r.top}px)`, duration: 0.8, ease: "expo.out" }); });
    c.addEventListener("pointerleave", () => gsap.to(real, { clipPath: "circle(0% at 50% 50%)", duration: 0.5, ease: "power3.in" }));
  });
  if (reduced) return;
  if (mobile()) {
    // phones: swipe through like a stack of postcards; the one in the middle turns into the real photo
    const reals = cards.map((c) => $(".pcard__real", c));
    let shown = -1, queued = false;
    const flow = () => {
      queued = false;
      const mid = host.scrollLeft + host.clientWidth / 2;
      let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const d = (c.offsetLeft + c.offsetWidth / 2 - mid) / c.offsetWidth;
        if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
        gsap.set(c, { rotateY: gsap.utils.clamp(-28, 28, -d * 32), rotate: d * 4, scale: 1 - Math.min(0.12, Math.abs(d) * 0.12), transformPerspective: 800 });
      });
      if (best !== shown && bd < 0.25) {
        if (shown >= 0) gsap.to(reals[shown], { clipPath: "circle(0% at 50% 50%)", duration: 0.4, ease: "power3.in" });
        shown = best;
        gsap.fromTo(reals[best], { clipPath: "circle(0% at 50% 60%)" }, { clipPath: "circle(150% at 50% 60%)", duration: 0.9, ease: "expo.out", delay: 0.25 });
      }
    };
    host.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(flow); } }, { passive: true });
    gsap.from(cards, { x: (i) => (i % 2 ? 140 : -140), rotate: (i) => (i % 2 ? 12 : -12), autoAlpha: 0, duration: 1, ease: "back.out(1.4)", stagger: 0.08, scrollTrigger: { trigger: host, start: "top 80%" }, onComplete: flow });
    return;
  }
  const n = cards.length, mid = (n - 1) / 2;
  const spread = () => Math.min(230, innerWidth / 7.2);
  gsap.set(cards, { xPercent: -50, yPercent: -50, left: "50%", top: "50%" });
  gsap.timeline({ scrollTrigger: { trigger: host, start: "top 85%", end: "center 45%", scrub: 1 } })
    .fromTo(cards, { x: 0, y: 140, rotate: (i) => (i - mid) * 3 + gsap.utils.random(-6, 6) }, { x: (i) => (i - mid) * spread(), y: (i) => Math.abs(i - mid) ** 2 * 14, rotate: (i) => (i - mid) * 7, ease: "power2.out" });
  cards.forEach((c, i) => {
    c.addEventListener("pointerenter", () => gsap.to(c, { y: Math.abs(i - mid) ** 2 * 14 - 50, rotate: 0, scale: 1.08, zIndex: 20, duration: 0.5, ease: "back.out(2)" }));
    c.addEventListener("pointerleave", () => gsap.to(c, { y: Math.abs(i - mid) ** 2 * 14, rotate: (i - mid) * 7, scale: 1, zIndex: i, duration: 0.6, ease: "power3.out" }));
  });
}

/* ================= comic ================= */
function buildComic() {
  const sec = $("[data-comic]");
  const panels = $$(".panel", sec);
  if (reduced) return;
  gsap.set(panels, { autoAlpha: 0, y: 80 });
  gsap.set($$("[data-b]", sec), { scale: 0, transformOrigin: "0% 100%" });
  gsap.set("[data-stamp]", { scale: 3, autoAlpha: 0, transformOrigin: "195px 142px" });
  gsap.set("[data-receipt]", { clipPath: "inset(0 0 100% 0)" });
  gsap.set("[data-cab]", { x: -260 });
  gsap.set(".panel__bubble", { scale: 0, rotate: -10 });
  onceVisible(sec, () => {
    const tl = gsap.timeline();
    tl.to(panels, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.18, ease: "steps(6)" })
      .to($$("[data-b]", panels[0]), { scale: 1, duration: 0.45, ease: "back.out(3)", stagger: 0.35 }, 0.5)
      .to("[data-receipt]", { clipPath: "inset(0 0 0% 0)", duration: 1, ease: "steps(8)" }, 0.9)
      .to("[data-stamp]", { scale: 1, autoAlpha: 1, duration: 0.25, ease: "power4.in" }, 1.9)
      .to(panels[1], { keyframes: { x: [0, -6, 5, -3, 0] }, duration: 0.3 }, 2.15)
      .to("[data-cab]", { x: 0, duration: 1.2, ease: "power3.out" }, 1.6)
      .to("[data-cab]", { keyframes: { y: [0, 4, -2, 0] }, duration: 0.4 }, 2.7)
      .to(".panel__bubble", { scale: 1, rotate: (i) => [-3, 2, -2][i], duration: 0.5, stagger: 0.25, ease: "back.out(3)" }, 2.2);
    gsap.to(".dot", { y: -4, duration: 0.35, repeat: -1, yoyo: true, stagger: 0.12, ease: "sine.inOut", delay: 1.6 });
    gsap.to("[data-wave]", { rotate: 18, transformOrigin: "96px 122px", duration: 0.3, repeat: -1, yoyo: true, delay: 3 });
  }, "0px 0px -25% 0px");
}

/* ================= trust: polaroids + notes + reel ================= */
function buildTrust() {
  const pile = $("[data-pile]");
  const picks = ["g02", "g05", "g07", "g10", "g12", "g15", "g18", "g21", "g24", "g27"];
  const caps = ["family trip", "on the road", "bags packed", "hill views", "happy guests", "road trip crew", "made it!", "group yatra", "smiles all round", "see you again"];
  pile.innerHTML = picks.map((g, i) => `<figure class="polaroid" data-drag style="--r:${(i * 37) % 22 - 11}deg"><img src="/img/guests/${g}.webp" alt="Guests with their Uttarakhand Cab" loading="lazy" draggable="false" /><figcaption class="hand">${caps[i]}</figcaption></figure>`).join("");
  const notes = $("[data-notes]");
  const cols = ["#fff59a", "#ffd0b8", "#c9ecd8", "#cfe5f6"];
  notes.innerHTML = REVIEWS.slice(0, 4).map((r, i) => `<blockquote class="note" style="--c:${cols[i]};--r:${[-3, 2, -1.5, 3][i]}deg" data-swing><span class="tape" style="left:38%;top:-12px"></span><p>“${r.text}”</p><footer><b>${r.name}</b><span>${r.trip} · Google · ${r.date}</span></footer><span class="note__stars" aria-label="5 stars">★★★★★</span></blockquote>`).join("");
  const pol = $$(".polaroid", pile);
  if (!reduced) {
    const w = () => pile.clientWidth, h = () => pile.clientHeight;
    gsap.set(pol, { x: () => w() / 2 - 100, y: () => h() / 2 - 120, rotate: (i) => (i % 2 ? 4 : -4) * (i / 3) });
    onceVisible(pile, () => gsap.to(pol, { x: (i) => (i % 4) * (w() - 210) / 3 + gsap.utils.random(-14, 14), y: (i) => Math.floor(i / 4) * (h() - 260) / 2 + gsap.utils.random(-10, 10), rotate: () => gsap.utils.random(-14, 14), duration: 1.3, ease: "expo.out", stagger: 0.06 }), "0px 0px -20% 0px");
  }
  const v = $<HTMLVideoElement>("[data-reel-video]");
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.3 }).observe(v);
  if (!reduced) {
    gsap.from(".phone", { rotate: -18, y: 160, autoAlpha: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: "[data-reel]", start: "top 80%" } });
    gsap.from(".reel__st", { scale: 0, rotate: 40, duration: 0.8, ease: "back.out(3)", scrollTrigger: { trigger: "[data-reel]", start: "top 60%" } });
    gsap.from($$(".note", notes), { y: 90, rotate: () => gsap.utils.random(-20, 20), autoAlpha: 0, duration: 1, ease: "back.out(1.6)", stagger: 0.12, scrollTrigger: { trigger: notes, start: "top 80%" } });
  }
}

/* ================= services: sticker peel ================= */
function buildServices() {
  if (!finePointer || reduced) return;
  $$(".svc").forEach((s) => {
    const st = $(".svc__st", s);
    s.addEventListener("pointermove", (e) => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; gsap.to(s, { rotateY: x * 14, rotateX: -y * 14, duration: 0.4 }); gsap.to(st, { x: x * 26, y: y * 20, rotate: x * 20, duration: 0.5 }); });
    s.addEventListener("pointerleave", () => { gsap.to(s, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "elastic.out(1,0.5)" }); gsap.to(st, { x: 0, y: 0, rotate: 0, duration: 0.8, ease: "elastic.out(1,0.5)" }); });
  });
}

export default function home() {
  buildHero();
  buildServices();
  buildGarage();
  buildMap();
  buildDeck();
  buildPostcards();
  buildComic();
  buildTrust();
  document.fonts.ready.then(() => {
    if (!reduced) $$("[data-hero-st]").forEach((s) => gsap.set(s, { autoAlpha: 0 }));
    openVeil(() => {
      heroHeadline(0.05);
      if (!reduced) $$("[data-hero-st]").forEach((s, i) => slap(s, 0.7 + i * 0.16));
    }).then(() => lenis.start());
    ScrollTrigger.refresh();
  });
}
