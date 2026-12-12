/* Night CTA: a living paper valley. Layers, back to front:
   painted art (moon, windows, chimneys, hanging stars get real light) → drifting valley mist →
   twinkling sky + shooting stars → blurred near pines (depth) → snow that comes and goes → headlight beam */
import { gsap, ScrollTrigger, $, $$, reduced, finePointer, mobile, onTilt } from "./core";

type Flake = { x: number; y: number; r: number; z: number; vy: number; ph: number; sw: number };

function pine(x: number, base: number, h: number, w: number) {
  // a layered paper pine: three stacked triangles
  let d = "";
  for (let k = 0; k < 4; k++) {
    const top = base - h + k * h * 0.22, bw = w * (0.45 + k * 0.2), by = top + h * 0.38;
    d += `M${x} ${top}L${x + bw} ${by}L${x - bw} ${by}Z`;
  }
  return d + `M${x - w * 0.08} ${base - h * 0.05}h${w * 0.16}v${h * 0.1}h${-w * 0.16}Z`;
}

export function initNight() {
  const sec = $("[data-night]");
  if (sec) night(sec);
  footWord();
}

function night(sec: HTMLElement) {
  const art = $("[data-night-art]", sec), bg = $("[data-night-bg]", sec);
  /* ---- cover-fit the art so painted features and their glows line up ---- */
  const fitArt = () => {
    const W = bg.clientWidth, H = bg.clientHeight, k = Math.max(W / 1536, H / 1024);
    gsap.set(art, { width: 1536 * k, height: 1024 * k });
  };
  fitArt(); new ResizeObserver(fitArt).observe(bg);

  /* ---- near pines, out of focus, frame both bottom corners ---- */
  const near = $<SVGSVGElement>("[data-near]", sec);
  let d1 = "", d2 = "";
  [[-40, 520, 430, 120], [70, 520, 330, 95], [150, 520, 250, 70], [1420, 520, 380, 110], [1530, 520, 470, 130], [1640, 520, 300, 90]].forEach(([x, b, h, w]) => (d1 += pine(x, b, h, w)));
  [[260, 520, 170, 50], [1310, 520, 200, 58], [1220, 520, 130, 40]].forEach(([x, b, h, w]) => (d2 += pine(x, b, h, w)));
  near.innerHTML = `<defs><filter id="nb1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.5"/></filter><filter id="nb2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs><g class="near__far" filter="url(#nb1)"><path d="${d2}"/></g><g class="near__near" filter="url(#nb2)"><path d="${d1}"/></g>`;

  /* ---- sky: twinkle, sparkle, shooting stars ---- */
  const cv = $<HTMLCanvasElement>("[data-stars]", sec), cx = cv.getContext("2d")!;
  const sv = $<HTMLCanvasElement>("[data-snow]", sec), sx = sv.getContext("2d")!;
  let w = 0, h = 0, on = false;
  const stars = Array.from({ length: mobile() ? 70 : 150 }, () => ({ x: Math.random(), y: Math.random() * 0.42, r: Math.random() * 1.3 + 0.25, p: Math.random() * 6, s: 0.6 + Math.random() * 2.2, warm: Math.random() < 0.3 }));
  const fit = () => {
    const dpr = Math.min(devicePixelRatio, mobile() ? 1.25 : 1.5); // soft light: no need for full retina
    w = sec.clientWidth; h = sec.clientHeight;
    for (const [c, x] of [[cv, cx], [sv, sx]] as const) { c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  };
  fit(); new ResizeObserver(fit).observe(sec);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) storm.kick(); }).observe(sec);

  type Shot = { x: number; y: number; a: number; len: number; t: number; sp: number };
  const shots: Shot[] = [];
  const launch = () => {
    const a = (Math.PI / 180) * gsap.utils.random(18, 34);
    shots.push({ x: gsap.utils.random(w * 0.35, w * 1.05), y: gsap.utils.random(-10, h * 0.22), a, len: gsap.utils.random(120, 260), t: 0, sp: gsap.utils.random(0.012, 0.02) });
  };

  // flakes are stamped from two pre-rendered sprites instead of building a gradient per flake per frame
  const sprite = (stops: [number, string][]) => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d")!, rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); stops.forEach(([o, col]) => rg.addColorStop(o, col)); g.fillStyle = rg; g.fillRect(0, 0, 32, 32); return c; };
  const SOFT = sprite([[0, "rgba(255,255,255,.7)"], [1, "rgba(255,255,255,0)"]]);
  const HARD = sprite([[0, "rgba(244,247,255,1)"], [0.55, "rgba(244,247,255,.9)"], [0.8, "rgba(244,247,255,.25)"], [1, "rgba(244,247,255,0)"]]);

  /* ---- snow: three depths, gusty wind, and it comes in waves ---- */
  const flakes: Flake[] = [];
  const MAX = mobile() ? 110 : 280;
  const mkFlake = (top: boolean): Flake => {
    const z = Math.random() ** 1.6; // most are far away
    return { x: Math.random() * (w + 200) - 100, y: top ? -10 - Math.random() * 60 : Math.random() * h, z, r: 0.6 + z * 4.4, vy: 18 + z * 70, ph: Math.random() * 6.28, sw: 0.5 + Math.random() * 1.5 };
  };
  // intensity 0..1 drifts between calm and a proper flurry
  const storm = { k: 0, target: 1, next: 0, kick() { this.target = 1; this.next = performance.now() + 9000; } };
  let wind = 0, gust = 0, px = 0.5, last = performance.now();

  if (finePointer && !reduced) sec.addEventListener("pointermove", (e) => { const r = sec.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; });

  gsap.ticker.add(() => {
    if (!on) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), t = now / 1000;
    last = now;

    /* stars */
    cx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const tw = reduced ? 0.8 : 0.3 + 0.7 * Math.abs(Math.sin(t * s.s + s.p));
      cx.globalAlpha = tw;
      cx.fillStyle = s.warm ? "#ffe6b0" : "#eef3ff";
      cx.beginPath(); cx.arc(s.x * w, s.y * h, s.r, 0, 6.283); cx.fill();
      if (s.r > 1.3 && tw > 0.9) { // the brightest ones flare into a cross
        cx.globalAlpha = (tw - 0.9) * 6; cx.strokeStyle = cx.fillStyle; cx.lineWidth = 0.8;
        const L = s.r * 6; cx.beginPath(); cx.moveTo(s.x * w - L, s.y * h); cx.lineTo(s.x * w + L, s.y * h); cx.moveTo(s.x * w, s.y * h - L); cx.lineTo(s.x * w, s.y * h + L); cx.stroke();
      }
    }
    if (!reduced) {
      if (Math.random() < 0.007) { launch(); if (Math.random() < 0.25) gsap.delayedCall(0.18, launch); }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; s.t += s.sp;
        if (s.t >= 1) { shots.splice(i, 1); continue; }
        const travel = s.t * 520, hx = s.x - Math.cos(s.a) * travel, hy = s.y + Math.sin(s.a) * travel;
        const fade = Math.sin(s.t * Math.PI), tx = hx + Math.cos(s.a) * s.len, ty = hy - Math.sin(s.a) * s.len;
        const g = cx.createLinearGradient(hx, hy, tx, ty);
        g.addColorStop(0, `rgba(255,244,214,${fade})`); g.addColorStop(0.25, `rgba(255,214,140,${fade * 0.5})`); g.addColorStop(1, "rgba(255,214,140,0)");
        cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = 2.2; cx.lineCap = "round";
        cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(tx, ty); cx.stroke();
        const rg = cx.createRadialGradient(hx, hy, 0, hx, hy, 9); rg.addColorStop(0, `rgba(255,250,230,${fade})`); rg.addColorStop(1, "rgba(255,250,230,0)");
        cx.fillStyle = rg; cx.beginPath(); cx.arc(hx, hy, 9, 0, 6.283); cx.fill();
      }
    }
    cx.globalAlpha = 1;

    /* snow */
    sx.clearRect(0, 0, w, h);
    if (reduced) return;
    if (now > storm.next) { storm.target = storm.target > 0.5 ? gsap.utils.random(0.05, 0.25) : gsap.utils.random(0.7, 1); storm.next = now + gsap.utils.random(7000, 13000); }
    storm.k += (storm.target - storm.k) * dt * 0.35;
    if (Math.random() < 0.004) gust = gsap.utils.random(-1, 1) * 60;
    gust *= 1 - dt * 0.6;
    wind += ((px - 0.5) * 80 + gust + 14 - wind) * dt * 1.5;
    const want = Math.round(MAX * storm.k);
    while (flakes.length < want) flakes.push(mkFlake(flakes.length > 20));
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.y += f.vy * dt;
      f.x += (wind * (0.3 + f.z) + Math.sin(t * f.sw + f.ph) * 14 * (0.4 + f.z)) * dt;
      if (f.y > h + 10 || f.x > w + 120 || f.x < -120) { if (flakes.length > want) flakes.splice(i, 1); else Object.assign(f, mkFlake(true)); continue; }
      const a = 0.35 + f.z * 0.6;
      sx.globalAlpha = a;
      if (f.z > 0.72) { const R = f.r * 1.8; sx.drawImage(SOFT, f.x - R, f.y - R, R * 2, R * 2); } // near flakes are out of focus
      else { const R = f.r * 0.75; sx.drawImage(HARD, f.x - R, f.y - R, R * 2, R * 2); }
    }
    sx.globalAlpha = 1;
  });

  /* ---- pointer headlight ---- */
  const beam = $("[data-beam]", sec);
  if (finePointer && !reduced) {
    const bx = gsap.quickTo(beam, "x", { duration: 0.8, ease: "power3" }), by = gsap.quickTo(beam, "y", { duration: 0.8, ease: "power3" });
    gsap.set(beam, { x: innerWidth * 0.25, y: innerHeight * 0.8 });
    // depth: each layer slides a different amount with the pointer
    const layers: [Element, number][] = [[art, 10], [$("[data-mist]", sec), 22], [near, 46]];
    const movers = layers.map(([el, k]) => [gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }), gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }), k] as const);
    sec.addEventListener("pointermove", (e) => {
      const r = sec.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      bx(e.clientX - r.left); by(e.clientY - r.top);
      movers.forEach(([mx, my, k]) => { mx(-nx * k); my(-ny * k * 0.4); });
    });
  } else if (!reduced) {
    // phones: the headlight sweeps the valley on its own, tilt the phone for depth, tap to aim it
    gsap.set(beam, { x: sec.clientWidth * 0.2, y: sec.clientHeight * 0.75 });
    const sweep = gsap.to(beam, { keyframes: { x: [sec.clientWidth * 0.2, sec.clientWidth * 0.8, sec.clientWidth * 0.45, sec.clientWidth * 0.2], y: [sec.clientHeight * 0.75, sec.clientHeight * 0.55, sec.clientHeight * 0.4, sec.clientHeight * 0.75] }, duration: 9, ease: "sine.inOut", repeat: -1, paused: true });
    new IntersectionObserver(([e]) => (e.isIntersecting ? sweep.play() : sweep.pause())).observe(sec);
    sec.addEventListener("pointerdown", (e) => { const r = sec.getBoundingClientRect(); sweep.pause(); gsap.to(beam, { x: e.clientX - r.left, y: e.clientY - r.top, duration: 0.6, ease: "power3.out", onComplete: () => { gsap.delayedCall(2.5, () => sweep.play()); } }); });
    const layers: [Element, number][] = [[art, 12], [$("[data-mist]", sec), 26], [near, 54]];
    const movers = layers.map(([el, k]) => [gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }), gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }), k] as const);
    onTilt((x, y) => { px = 0.5 + x; movers.forEach(([mx, my, k]) => { mx(-x * k); my(-y * k * 0.4); }); });
  } else gsap.set(beam, { x: innerWidth * 0.2, y: innerHeight * 0.8 });

  if (reduced) return;
  /* ---- scroll depth: far layers crawl, near layers rush ---- */
  const st = { trigger: sec, start: "top bottom", end: "bottom top", scrub: true };
  gsap.fromTo(bg, { yPercent: -7, scale: 1.14 }, { yPercent: 5, scale: 1, ease: "none", scrollTrigger: st });
  gsap.fromTo("[data-mist]", { yPercent: 10 }, { yPercent: -6, ease: "none", scrollTrigger: st });
  gsap.fromTo(near, { yPercent: 28 }, { yPercent: -4, ease: "none", scrollTrigger: st });
  // the moon brightens as the scene settles in
  gsap.fromTo($(".nx--moon", sec), { opacity: 0.2, scale: 0.7 }, { opacity: 1, scale: 1, ease: "none", scrollTrigger: { trigger: sec, start: "top 80%", end: "top 10%", scrub: true } });
  // windows switch on one by one, then keep a fire-light flicker
  const wins = $$(".nx-win", sec);
  gsap.set(wins, { opacity: 0 });
  ScrollTrigger.create({ trigger: sec, start: "top 55%", once: true, onEnter: () => {
    gsap.to(gsap.utils.shuffle([...wins]), { opacity: 1, duration: 0.15, ease: "steps(2)", stagger: 0.16 });
    wins.forEach((wn) => gsap.to(wn, { opacity: () => gsap.utils.random(0.55, 1), duration: () => gsap.utils.random(0.08, 0.4), repeat: -1, repeatRefresh: true, ease: "none", delay: 2.2 }));
  } });
  gsap.from($$(".night__btns .btn", sec), { y: 50, autoAlpha: 0, stagger: 0.1, duration: 1, ease: "back.out(2)", scrollTrigger: { trigger: sec, start: "top 55%" } });
}

/* ---- footer wordmark: one word, fitted edge to edge; a cab drives over it and the letters ride the bump ---- */
function footWord() {
  const fw = $("[data-footword]");
  if (!fw) return;
  const word = fw.textContent!.trim();
  fw.innerHTML = [...word].map((c) => `<span>${c}</span>`).join("");
  const letters = $$("span", fw);
  const wrap = fw.parentElement!;
  const fitWord = () => {
    fw.style.fontSize = "100px";
    const k = (wrap.clientWidth * 0.985) / fw.scrollWidth;
    fw.style.fontSize = `${100 * k}px`;
  };
  fitWord();
  document.fonts.ready.then(fitWord);
  new ResizeObserver(fitWord).observe(wrap);
  if (reduced) return;
  gsap.from(letters, { yPercent: 110, rotate: () => gsap.utils.random(-12, 12), duration: 1.1, ease: "back.out(1.6)", stagger: { each: 0.045, from: "start" }, scrollTrigger: { trigger: wrap, start: "top 95%" } });
  const car = $("[data-footcar]");
  const bump = letters.map((l) => gsap.quickTo(l, "yPercent", { duration: 0.5, ease: "back.out(3)" }));
  const drive = (p: number) => {
    const W = wrap.clientWidth, cxp = -0.08 * W + p * 1.16 * W;
    gsap.set(car, { x: cxp, y: -Math.abs(Math.sin(p * 40)) * 3 });
    letters.forEach((l, i) => { const c = l.offsetLeft + l.offsetWidth / 2, d = Math.abs(c - cxp - car.offsetWidth / 2); bump[i](d < l.offsetWidth * 0.7 ? -16 : 0); });
  };
  ScrollTrigger.create({ trigger: wrap, start: "top bottom", end: "bottom bottom", scrub: 0.6, onUpdate: (s) => drive(s.progress) });
  drive(0);
  // each letter is still a hover toy
  letters.forEach((l) => l.addEventListener("pointerenter", () => gsap.fromTo(l, { rotate: 0 }, { keyframes: { rotate: [-8, 6, -3, 0], scale: [1.08, 1.04, 1, 1] }, duration: 0.7 })));
}
