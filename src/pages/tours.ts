import { sampler } from "./routeMotion";
import { gsap, ScrollTrigger, $, $$, reduced, onceVisible, mobile, lenis } from "../core";
import { PACKAGES, wa, inr } from "../data";

const DAYS = [
  ["Day 1", "Haridwar → Barkot", "Pickup in Haridwar, Rishikesh or Dehradun. Drive via Mussoorie and Kempty Falls into the Yamuna valley."],
  ["Day 2", "Yamunotri darshan", "Drive to Janki Chatti, then about 6 km up to the temple. Back to Barkot for the night."],
  ["Day 3", "Barkot → Uttarkashi", "A gentler day along the rivers. Evening at Kashi Vishwanath temple, Uttarkashi."],
  ["Day 4", "Gangotri darshan", "Up the Bhagirathi valley past Harsil to Gangotri, then back down to Uttarkashi."],
  ["Day 5", "Uttarkashi → Guptkashi", "The long one, via Tehri. Overnight near Guptkashi or Sitapur."],
  ["Day 6", "Kedarnath", "Drop at Sonprayag. Trek from Gaurikund, or fly from Phata, Sersi or Guptkashi."],
  ["Day 7", "Kedarnath → Guptkashi", "Morning darshan, return to the road head. Your driver is waiting."],
  ["Day 8", "Guptkashi → Badrinath", "Over Chopta's meadows and Joshimath to Badrinath. Evening aarti."],
  ["Day 9", "Badrinath → Rudraprayag", "Mana village in the morning, then down the Alaknanda."],
  ["Day 10", "Back to Haridwar", "Via Devprayag, where the Bhagirathi and Alaknanda become the Ganga."],
];

export default function tours() {
  /* hero: the paper diorama drifts and zooms */
  if (!reduced) {
    gsap.matchMedia().add("(min-width: 1081px) and (aspect-ratio > 6/5)", () => {
      gsap.fromTo("[data-th-img] img", { scale: 1.25, yPercent: -4 }, { scale: 1.05, yPercent: 6, ease: "none", scrollTrigger: { trigger: "[data-th]", start: "top top", end: "bottom top", scrub: true } });
      gsap.from("[data-th-img]", { clipPath: "inset(30% 20% 30% 20% round 40px)", duration: 1.6, ease: "expo.inOut", delay: 0.6 });
    });
    $$(".th__st").forEach((s, i) => gsap.to(s, { y: -14, rotate: i % 2 ? 6 : -6, duration: 2 + i * 0.4, repeat: -1, yoyo: true, ease: "sine.inOut" }));
  }

  tagLine();
  // the road is drawn to the day cards' final height, so wait for the fonts that set it
  document.fonts.ready.then(tripRoad);

  /* heli flies its path across the section */
  if (!reduced) {
    gsap.to("[data-heli-fly]", { motionPath: { path: "#heli-path", align: "#heli-path", alignOrigin: [0.5, 0.5], autoRotate: false }, ease: "none", scrollTrigger: { trigger: "[data-heli]", start: "top bottom", end: "bottom top", scrub: 1 } });
    gsap.to("[data-heli-fly]", { rotate: -6, y: -8, duration: 0.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
    const checks = $$("[data-checks] li");
    onceVisible($("[data-checks]"), () => checks.forEach((c, i) => gsap.delayedCall(0.3 + i * 0.18, () => c.classList.add("is-on"))));
    const kit = $$("[data-kit] li");
    kit.forEach((k, i) => ScrollTrigger.create({ trigger: k, start: "top 75%", onEnter: () => gsap.delayedCall(i * 0.05, () => k.classList.add("is-on")) }));
  } else { $$("[data-checks] li, [data-kit] li").forEach((c) => c.classList.add("is-on")); }

  $$<HTMLVideoElement>("video[data-autoplay]").forEach((v) => new IntersectionObserver(([e]) => { if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.3 }).observe(v));
}

/* =========================================================================
   Luggage tags on a washing line, out in the mountain wind.
   The line drifts (a marquee pushed by the wind); every tag is a damped
   pendulum hanging off a rope that sags and ripples; gusts roll across the
   line from left to right, carrying streaks and leaves with them.
   ========================================================================= */
const TAG_COLORS = ["#ffb21a", "#a9d6e5", "#f6c9b8", "#cfe3c4", "#ffe08a", "#d9e6f7", "#f3d9a6", "#fff"];
const tagHTML = (p: (typeof PACKAGES)[number], i: number, clone: boolean) => `
  <article class="tag" style="--c:${TAG_COLORS[i]}" ${clone ? 'aria-hidden="true" inert' : ""}>
    <span class="tag__string" aria-hidden="true"></span>
    <div class="tag__body">
      <span class="tag__hole" aria-hidden="true"></span>
      <img src="${p.img}" alt="" loading="lazy" draggable="false" />
      <span class="tag__days">${p.days} days</span>
      <h3>${p.name}</h3>
      <p class="tag__sub">${p.sub}</p>
      <p class="tag__fare">${p.sedan ? `<b>${inr(p.sedan)}</b> sedan<br/><b>${inr(p.suv)}</b> SUV` : `<b>Daily rate</b><br/>quoted on WhatsApp`}</p>
      <small>${p.note}</small>
      <a class="btn btn--sm" href="${wa(`Hi, I'm interested in the ${p.name} (${p.days} days) trip.`)}" target="_blank" rel="noopener" draggable="false">Enquire</a>
    </div>
  </article>`;

function tagLine() {
  const box = $("[data-tags]"), track = $("[data-track]"), line = $("[data-line]");
  track.innerHTML = PACKAGES.map((p, i) => tagHTML(p, i, false)).join("") + PACKAGES.map((p, i) => tagHTML(p, i, true)).join("");
  const tags = $$(".tag", track);
  if (reduced) { line.classList.add("is-static"); return; }

  const ropeSvg = $<SVGSVGElement>("[data-rope]"), ropeMain = $<SVGPathElement>(".rope__main", ropeSvg), ropeShadow = $<SVGPathElement>(".rope__shadow", ropeSvg);
  const windSvg = $<SVGSVGElement>("[data-wind]"), leaves = $("[data-leaves]");
  const ROPE_Y = 22, SAG = 46, TRACK_TOP = 62; // px inside .line
  let W = line.clientWidth, half = track.scrollWidth / 2;
  const measure = () => { W = line.clientWidth; half = track.scrollWidth / 2; ropeSvg.setAttribute("viewBox", `0 0 ${W} 140`); windSvg.setAttribute("viewBox", `0 0 ${W} ${line.clientHeight}`); };
  measure(); new ResizeObserver(measure).observe(line);

  /* gusts: scheduled events, felt by each tag a little later the further right it hangs */
  type Gust = { t0: number; a: number; len: number };
  const gusts: Gust[] = [];
  let nextGust = 1.2;
  const shape = (dt: number, g: Gust) => (dt < 0 || dt > g.len ? 0 : dt < 0.5 ? (dt / 0.5) ** 2 : Math.exp(-(dt - 0.5) * 2.2 / g.len * 3));
  const gustAt = (t: number) => gusts.reduce((s, g) => s + g.a * shape(t - g.t0, g), 0);

  const ropeY = (x: number, t: number, g: number) => {
    const u = gsap.utils.clamp(0, 1, x / W);
    return ROPE_Y + SAG * 4 * u * (1 - u) * (1 - g * 0.18) + Math.sin(x / 140 - t * 3.2) * (1.5 + g * 7) * Math.sin(Math.PI * u);
  };

  const sim = tags.map(() => ({ a: 0, v: 0, drop: -460 }));
  let offset = 0, speed = 34, speedK = 1, scrollV = 0, on = false, dragging = false, dragV = 0;
  let px = -1e4, pvx = 0, lastPx = 0;
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(line);
  ScrollTrigger.create({ trigger: line, start: "top bottom", end: "bottom top", onUpdate: (s) => (scrollV = s.getVelocity()) });

  // the tags drop onto the line the first time it shows up
  let dropped = false;
  ScrollTrigger.create({ trigger: line, start: "top 80%", once: true, onEnter: () => {
    sim.forEach((s, i) => gsap.to(s, { drop: 0, duration: 1.5, ease: "elastic.out(1,0.45)", delay: (i % PACKAGES.length) * 0.08, onComplete: () => (dropped = true) }));
  } });

  // hover: the wind drops and the line stops so a tag can be read and clicked
  box.addEventListener("pointerenter", () => gsap.to({ k: speedK }, { k: 0, duration: 0.8, ease: "power2.out", onUpdate() { speedK = this.targets()[0].k; } }));
  box.addEventListener("pointerleave", () => { px = -1e4; gsap.to({ k: speedK }, { k: 1, duration: 1.4, ease: "power2.in", onUpdate() { speedK = this.targets()[0].k; } }); });
  box.addEventListener("pointermove", (e) => { const r = line.getBoundingClientRect(); const x = e.clientX - r.left; pvx = x - lastPx; lastPx = x; px = x; });

  // drag (mouse or touch) to browse; a real drag swallows the click
  let downX = 0, moved = false, lastX = 0;
  box.addEventListener("pointerdown", (e) => { dragging = true; moved = false; downX = lastX = e.clientX; dragV = 0; box.setPointerCapture(e.pointerId); });
  box.addEventListener("pointermove", (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; if (Math.abs(e.clientX - downX) > 6) moved = true; offset += dx; dragV = dx * 60; sim.forEach((s) => (s.v -= dx * 0.9)); });
  const up = () => { dragging = false; };
  box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
  box.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener("pointerdown", () => lenis.stop()); addEventListener("pointerup", () => lenis.start());

  /* streaks + leaves that ride a gust */
  const LEAF = ["#2f6b4f", "#1e4a38", "#ffb21a", "#f2661b", "#cfe3c4"];
  const streak = () => {
    const y = gsap.utils.random(60, line.clientHeight - 80), len = gsap.utils.random(180, 380), x0 = gsap.utils.random(-100, W * 0.6);
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", `M${x0} ${y} c ${len * 0.3} -18, ${len * 0.6} 18, ${len} 0 c 30 -8, 40 -30, 18 -36`);
    windSvg.append(p);
    gsap.timeline({ onComplete: () => p.remove() })
      .fromTo(p, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.55, ease: "power2.in" })
      .to(p, { drawSVG: "100% 100%", duration: 0.5, ease: "power2.out" });
  };
  const leaf = () => {
    const el = document.createElement("i");
    el.className = "leaf"; el.style.setProperty("--c", gsap.utils.random(LEAF));
    leaves.append(el);
    const y0 = gsap.utils.random(-20, line.clientHeight * 0.8), dur = gsap.utils.random(1.8, 3);
    gsap.set(el, { x: -40, y: y0, rotate: gsap.utils.random(0, 360), scale: gsap.utils.random(0.6, 1.2) });
    gsap.to(el, { x: W + 60, duration: dur, ease: "power1.in", onComplete: () => el.remove() });
    gsap.to(el, { y: y0 + gsap.utils.random(-120, 160), duration: dur, ease: "sine.inOut" });
    gsap.to(el, { rotate: `+=${gsap.utils.random(360, 900)}`, rotationX: gsap.utils.random(-180, 180), duration: dur, ease: "none" });
  };

  const t0 = performance.now();
  let last = t0;
  gsap.ticker.add(() => {
    if (!on) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000;
    last = now;
    if (t > nextGust) {
      const g = { t0: t, a: gsap.utils.random(0.55, 1), len: gsap.utils.random(1.6, 2.8) };
      gusts.push(g); nextGust = t + gsap.utils.random(3.5, 7.5);
      for (let i = 0; i < 4; i++) gsap.delayedCall(i * 0.18, streak);
      const nLeaves = mobile() ? 3 : 7;
      for (let i = 0; i < nLeaves; i++) gsap.delayedCall(gsap.utils.random(0, 0.9), leaf);
    }
    while (gusts.length && t - gusts[0].t0 > 6) gusts.shift();
    const gNow = gustAt(t) * speedK;

    // the wind pushes the whole line rightwards; scroll speed and drag add to it
    if (!dragging) {
      dragV *= 1 - dt * 3;
      offset += ((speed + gNow * 70) * speedK + scrollV * 0.04 * speedK + dragV) * dt;
    }
    offset = ((offset % half) + half) % half;
    gsap.set(track, { x: offset - half });

    // rope
    let d = "";
    for (let x = -20; x <= W + 20; x += 24) d += `${x === -20 ? "M" : "L"}${x} ${ropeY(x, t, gNow).toFixed(1)}`;
    ropeMain.setAttribute("d", d); ropeShadow.setAttribute("d", d);

    // tags: damped pendulums, each feeling the gust at its own position
    tags.forEach((el, i) => {
      const s = sim[i];
      const x = el.offsetLeft + el.offsetWidth / 2 + offset - half;
      if (x < -400 || x > W + 400) return;
      const delay = gsap.utils.clamp(0, 2, x / 700);
      const gHere = gustAt(t - delay) * speedK;
      const flutter = Math.sin(t * 4.3 + i * 1.7) * 1.4 + Math.sin(t * 7.1 + i) * 0.6;
      const near = Math.abs(px - x) < 160 ? pvx * 0.9 : 0;
      const force = -(2.5 + gHere * 15) * speedK - flutter * speedK - near - scrollV * 0.003;
      s.v += (force * 9 - s.a * 16 - s.v * 1.9) * dt;
      s.a = gsap.utils.clamp(-38, 38, s.a + s.v * dt * 6);
      gsap.set(el, { y: ropeY(x, t, gNow) - ROPE_Y + s.drop + (TRACK_TOP - 62), rotation: s.a, rotationY: s.a * 0.55 });
    });
    pvx *= 0.85;
  });
  void dropped;
}

/* =========================================================================
   The 10-day road. Real road layers (shadow, gravel shoulder, white edge
   lines, asphalt, centre dashes), roadside pines, milestones and the four
   Dhams pop up as the car passes; the car has headlights and exhaust.
   Day cards swing in from their side of the road.
   ========================================================================= */
const DHAM_STOPS: [number, string, string][] = [
  [1, "Yamunotri", "/img/gen/dham-yamunotri.webp"], [3, "Gangotri", "/img/gen/dham-gangotri.webp"],
  [5, "Kedarnath", "/img/gen/dham-kedarnath.webp"], [7, "Badrinath", "/img/gen/dham-badrinath.webp"],
];
const NEXT = ["YAMUNOTRI", "YAMUNOTRI", "GANGOTRI", "GANGOTRI", "KEDARNATH", "KEDARNATH", "BADRINATH", "BADRINATH", "HARIDWAR", "HARIDWAR"];

function tripRoad() {
  const trip = $("[data-trip]"), svg = $<SVGSVGElement>("[data-trip-svg]"), list = $("[data-days]");
  list.innerHTML = DAYS.map(([d, t, p], i) => `<li class="day ${i % 2 ? "day--r" : ""}"><span class="day__d">${d}</span><h3>${t}</h3><p>${p}</p><span class="day__stamp" aria-hidden="true">${i === 9 ? "home!" : "✓"}</span></li>`).join("");
  const days = $$(".day", list);
  const NS = "http://www.w3.org/2000/svg";

  const M = mobile(), W = trip.clientWidth, H = trip.clientHeight, cx = M ? 26 : W / 2, amp = M ? 8 : Math.min(150, W * 0.11);
  let d = `M${cx} 0`;
  const seg = H / DAYS.length;
  for (let i = 0; i < DAYS.length; i++) { const y = (i + 1) * seg, dir = i % 2 ? -1 : 1; d += ` C ${cx + dir * amp} ${y - seg * 0.7}, ${cx + dir * amp} ${y - seg * 0.3}, ${cx} ${y}`; }
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <defs><clipPath id="dham-clip"><circle cx="0" cy="0" r="38"/></clipPath>
      <radialGradient id="tbeam" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#ffd24a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb21a" stop-opacity="0"/></radialGradient></defs>
    <path d="${d}" class="trip__shadow" transform="translate(10 16)"/>
    <path d="${d}" class="trip__shoulder"/><path d="${d}" class="trip__gravel"/>
    <path d="${d}" class="trip__edge"/><path d="${d}" class="trip__asph"/><path d="${d}" class="trip__dash"/>
    <g class="trip__props" data-props></g>`;
  const dyn = document.createElementNS(NS, "svg");
  dyn.setAttribute("class", "trip__svg trip__dyn"); dyn.setAttribute("aria-hidden", "true"); dyn.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.after(dyn);
  dyn.innerHTML = `
    <path d="${d}" class="trip__glow" data-glow/>
    <path d="${d}" class="trip__done" id="trip-path"/>
    <g data-puffs></g>
    <g data-tcar><g transform="scale(${M ? 0.78 : 1.45})">
      <ellipse cx="3" cy="5" rx="17" ry="25" fill="#16120e" opacity=".22"/>
      <path class="tcar__beam" d="M-8 -22 L-40 -110 Q0 -124 40 -110 L8 -22 Z" fill="url(#tbeam)"/>
      <rect x="-12" y="-20" width="24" height="40" rx="9" fill="#fff" stroke="#16120e" stroke-width="3"/>
      <rect x="-7" y="-14" width="14" height="9" rx="3" fill="#a9d6e5" stroke="#16120e" stroke-width="2.2"/>
      <rect x="-6" y="-3" width="12" height="5" rx="2" fill="#ffb21a" stroke="#16120e" stroke-width="2"/>
      <rect x="-12" y="8" width="24" height="4" fill="#f2661b"/>
      <circle cx="-7" cy="-19" r="2.6" fill="#fff6c8" stroke="#16120e" stroke-width="1.4"/><circle cx="7" cy="-19" r="2.6" fill="#fff6c8" stroke="#16120e" stroke-width="1.4"/>
      <rect x="-10" y="18" width="5" height="3" rx="1" fill="#d9432b"/><rect x="5" y="18" width="5" height="3" rx="1" fill="#d9432b"/>
    </g></g>`;
  const path = $<SVGPathElement>("#trip-path"), car = $("[data-tcar]"), props = $("[data-props]"), puffs = $("[data-puffs]");
  const L = path.getTotalLength(), sample = sampler(d);
  const glow = $<SVGPathElement>("[data-glow]", dyn);

  /* roadside props, placed in the free strip either side of the road */
  type Prop = { el: SVGGElement; f: number; on: boolean };
  const list2: Prop[] = [];
  const at = (f: number) => {
    const { x, y, angle } = sample(f);
    const a = angle * Math.PI / 180;
    return { x, y, nx: -Math.sin(a), ny: Math.cos(a) };
  };
  const cardW = Math.min(400, W * 0.36), minX = cardW + 30, maxX = W - cardW - 30;
  const place = (f: number, off: number, html: string, side = 0) => {
    const q = at(f);
    let s = side || (Math.random() < 0.5 ? -1 : 1);
    let x = q.x + q.nx * off * s;
    if (!mobile() && (x < minX || x > maxX)) { s = -s; x = q.x + q.nx * off * s; }
    if (!mobile() && (x < minX || x > maxX)) return;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `translate(${x.toFixed(1)} ${(q.y + q.ny * off * s).toFixed(1)})`);
    g.innerHTML = `<g class="prop"><g class="prop__sh" transform="translate(4 6)">${html}</g>${html}</g>`;
    props.append(g);
    list2.push({ el: g.firstElementChild as SVGGElement, f, on: false });
  };
  const pineSvg = (h: number) => `<path d="M0 ${-h} L${h * 0.42} ${-h * 0.35} L${h * 0.22} ${-h * 0.35} L${h * 0.5} 0 L${-h * 0.5} 0 L${-h * 0.22} ${-h * 0.35} L${-h * 0.42} ${-h * 0.35} Z" fill="#2f6b4f" stroke="#16120e" stroke-width="2.5" stroke-linejoin="round"/><rect x="-3" y="0" width="6" height="${h * 0.16}" fill="#7a5233" stroke="#16120e" stroke-width="2"/>`;
  const stone = (name: string) => `<g transform="translate(0 -4)"><path d="M-17 18 V-12 a17 17 0 0 1 34 0 V18 Z" fill="#fffaf1" stroke="#16120e" stroke-width="2.5"/><path d="M-17 -8 V-12 a17 17 0 0 1 34 0 V-8 Z" fill="#ffb21a" stroke="#16120e" stroke-width="2.5"/><text y="7" text-anchor="middle" font-size="6.2" font-weight="800" font-family="Geist Mono Variable, monospace" fill="#16120e">${name}</text></g>`;
  const rock = () => `<path d="M-14 6 Q-12 -8 0 -9 Q12 -9 14 6 Z" fill="#b8ab96" stroke="#16120e" stroke-width="2.2"/>`;
  const dhamF = DHAM_STOPS.map(([i]) => (i + 0.72) / DAYS.length);
  for (let f = 0.025; f < 0.985 && !M; f += 0.021) {
    if (dhamF.some((x) => Math.abs(x - f) < 0.028)) continue;
    const r = Math.random(), off = gsap.utils.random(52, 80);
    const day = Math.min(9, Math.floor(f * 10));
    if (r < 0.62) place(f, off, `<g transform="translate(-10 4)">${pineSvg(gsap.utils.random(24, 38))}</g>${Math.random() < 0.6 ? `<g transform="translate(12 8)">${pineSvg(gsap.utils.random(18, 28))}</g>` : ""}`);
    else if (r < 0.8) place(f, off - 10, stone(NEXT[day]));
    else place(f, off - 14, rock());
  }
  if (!M) DHAM_STOPS.forEach(([i, name, img]) => {
    const f = (i + 0.72) / DAYS.length;
    const side = i % 2 ? 1 : -1;
    place(f, 112, `<circle r="44" fill="#fffaf1" stroke="#16120e" stroke-width="3"/><image href="${img}" x="-38" y="-38" width="76" height="76" clip-path="url(#dham-clip)" preserveAspectRatio="xMidYMid slice"/><g transform="translate(0 52)"><rect x="-46" y="-12" width="92" height="22" rx="11" fill="#16120e"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#ffb21a" font-family="Bricolage Grotesque Variable, sans-serif">${name}</text></g>`, side);
  });
  list2.forEach((p) => gsap.set(p.el, { scale: 0, transformOrigin: "50% 100%" }));

  /* day cards: each swings in from its own side */
  const cardTl = days.map((el, i) => {
    const left = i % 2 === 0;
    return gsap.timeline({ paused: true })
      .fromTo(el, { x: left ? -260 : 260, rotationY: left ? 55 : -55, rotation: left ? -8 : 8, autoAlpha: 0, transformOrigin: left ? "0% 50%" : "100% 50%" },
        { x: 0, rotationY: 0, rotation: left ? -1.2 : 1.2, autoAlpha: 1, duration: 1, ease: "back.out(1.3)" })
      .fromTo($(".day__stamp", el), { scale: 3, rotate: -40, autoAlpha: 0 }, { scale: 1, rotate: -12, autoAlpha: 1, duration: 0.35, ease: "power4.in" }, 0.55);
  });
  const shown = days.map(() => false);

  path.style.strokeDasharray = glow.style.strokeDasharray = String(L);
  let lastLen = 0, lastPuff = 0;
  const move = (p: number) => {
    const { x, y, angle } = sample(p);
    path.style.strokeDashoffset = glow.style.strokeDashoffset = String((1 - p) * L);
    car.setAttribute("transform", `translate(${x} ${y}) rotate(${angle + 90})`);
    days.forEach((dEl, i) => { const want = p >= (i + 0.25) / DAYS.length; if (want !== shown[i]) { shown[i] = want; want ? cardTl[i].play() : cardTl[i].reverse(); } });
    list2.forEach((pr) => { const want = p >= pr.f - 0.035; if (want !== pr.on) { pr.on = want; gsap.to(pr.el, { scale: want ? 1 : 0, duration: want ? 0.6 : 0.25, ease: want ? "back.out(2.6)" : "power2.in", rotation: want ? 0 : -10 }); } });
    // exhaust puffs while the car is moving
    const len = p * L, now = performance.now();
    if (Math.abs(len - lastLen) > 2 && now - lastPuff > 70 && !reduced) {
      lastPuff = now;
      const ang = angle * Math.PI / 180, back = len > lastLen ? -1 : 1;
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", String(x + Math.cos(ang) * 26 * back)); c.setAttribute("cy", String(y + Math.sin(ang) * 26 * back)); c.setAttribute("r", "5");
      c.setAttribute("class", "puff"); puffs.append(c);
      gsap.to(c, { attr: { r: gsap.utils.random(12, 18) }, x: gsap.utils.random(-14, 14), y: gsap.utils.random(-14, 14), opacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => c.remove() });
    }
    lastLen = len;
  };
  move(0.001);
  if (reduced) { move(1); cardTl.forEach((t) => t.progress(1)); return; }
  ScrollTrigger.create({ trigger: trip, start: "top 60%", end: "bottom 60%", scrub: 1, onUpdate: (s) => move(Math.max(0.001, s.progress)) });
  // headlights breathe; the car bobs on the road
  const lights = gsap.to(".tcar__beam", { opacity: 0.55, duration: 0.9, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true });
  new IntersectionObserver(([e]) => lights.paused(!e.isIntersecting)).observe(trip);
}
