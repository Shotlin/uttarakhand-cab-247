import { gsap, $, $$, reduced, mobile, lenis } from "../core";
import { Flip } from "gsap/Flip";
gsap.registerPlugin(Flip);
import { REVIEWS } from "../data";
import { IMG } from "../img.gen";

const G = Array.from({ length: 28 }, (_, i) => `/img/guests/g${String(i + 1).padStart(2, "0")}.webp`);
const sm = (src: string) => src.replace(".webp", "-sm.webp");
/** width/height attributes so the browser reserves each photo's box before it loads: nothing jumps */
const dims = (src: string) => { const d = IMG[src]; return d ? `width="${d[0]}" height="${d[1]}"` : ""; };
const IG: [string, string][] = [
  ["ig-top5", "Top 5 in Uttarakhand"], ["ig-crysta", "Innova Crysta"], ["ig-heli", "Kedarnath by helicopter"], ["ig-rating", "4.9★ on Google"],
  ["ig-wedding", "Wedding cars"], ["ig-ertiga", "Ertiga for families"], ["ig-corporate", "Corporate travel"], ["ig-trust", "Trusted since 2011"],
  ["ig-sedan", "Sedan airport runs"], ["ig-story", "Guest stories"], ["ig-2025-jul", "Monsoon 2025"], ["ig-2024-first", "Where it started"],
];

export default function stories() {
  /* ---------- polaroid explosion you can throw around ---------- */
  const zone = $("[data-explode-zone]");
  const picks = [2, 5, 8, 11, 14, 17, 20, 23, 26, 4, 9, 15, 21, 27].slice(0, mobile() ? 6 : 14);
  zone.innerHTML = picks.map((n) => `<figure class="xp" data-drag><img src="${sm(G[n - 1])}" ${dims(sm(G[n - 1]))} alt="" draggable="false" decoding="async" /></figure>`).join("");
  const xps = $$(".xp", zone);
  const W = () => zone.clientWidth, H = () => zone.clientHeight;
  xps.forEach((el, i) => {
    // place around the edges so the headline stays readable
    let x: number, y: number;
    if (mobile()) {
      // phones: a band above the headline and a band below the copy
      const top = i % 2 === 0, k = Math.floor(i / 2), n = Math.ceil(xps.length / 2);
      x = ((k + .5) / n) * W() - el.offsetWidth / 2;
      y = top ? 36 + (k % 2) * 12 : H() - el.offsetHeight - 40 - (k % 2) * 12;
    } else {
      const a = (i / xps.length) * Math.PI * 2 + 0.3;
      x = W() / 2 + Math.cos(a) * W() * 0.41 - 80; y = H() / 2 + Math.sin(a) * H() * 0.36 - 90;
    }
    gsap.set(el, { left: 0, top: 0, x: W() / 2 - 80, y: H() / 2 - 90, rotate: 0, scale: 0.2, autoAlpha: 0 });
    gsap.to(el, { x, y, rotate: mobile() ? (i % 3 - 1) * 7 : gsap.utils.random(-16, 16), scale: 1, autoAlpha: 1, duration: reduced ? 0 : 1.3, ease: "expo.out", delay: reduced ? 0 : 1 + i * 0.05 });
  });
  if (!reduced) {
    gsap.to(xps, { yPercent: (i) => mobile() ? -8 : -30 - (i % 4) * 25, rotate: (i) => (i % 2 ? 1 : -1) * (mobile() ? 8 : 20), ease: "none", scrollTrigger: { trigger: "[data-explode]", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- Instagram posts ---------- */
  const ig = $("[data-ig]");
  ig.innerHTML = IG.map(([f, cap], i) => `<a class="igp" href="https://www.instagram.com/uttarakhand.cab" target="_blank" rel="noopener" style="--r:${[-3, 2, -1, 3, -2, 1][i % 6]}deg"><img src="/img/ig/${f}.webp" ${dims(`/img/ig/${f}.webp`)} alt="Instagram post: ${cap}" loading="lazy" decoding="async" /><span>${cap}</span></a>`).join("");
  if (!reduced) {
    gsap.from($$(".igp", ig), { y: 120, rotate: () => gsap.utils.random(-20, 20), scale: 0.7, autoAlpha: 0, duration: 1, ease: "back.out(1.4)", stagger: { each: 0.06, from: "random" }, scrollTrigger: { trigger: ig, start: "top 80%" } });
  }

  /* ---------- masonry guest book + Flip lightbox ---------- */
  const mas = $("[data-masonry]");
  mas.innerHTML = G.map((src, i) => `<button class="gm" style="--r:${((i * 37) % 9) - 4}deg" aria-label="Open guest photo ${i + 1}" data-full="${src}"><span class="gm__in"><img src="${sm(src)}" ${dims(sm(src))} alt="Guests on an Uttarakhand Cab trip" loading="lazy" decoding="async" /></span></button>`).join("");
  const gms = $$<HTMLButtonElement>(".gm", mas);
  if (!reduced) {
    gms.forEach((g) => gsap.from($(".gm__in", g), { y: 80, rotate: gsap.utils.random(-12, 12), autoAlpha: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: g, start: "top 95%" } }));
    // columns drift at different speeds
    const cols = 4;
    gms.forEach((g, i) => gsap.to(g, { y: ((i % cols) - 1.5) * -40, ease: "none", scrollTrigger: { trigger: mas, start: "top bottom", end: "bottom top", scrub: true } }));
  }
  const lb = $("[data-lightbox]"), stage = $("[data-lb-stage]");
  let open: { big: HTMLImageElement; thumb: HTMLImageElement; btn: HTMLButtonElement } | null = null;
  const close = () => {
    if (!open) return;
    const { big, thumb, btn } = open; open = null;
    gsap.to(lb, { backgroundColor: "rgba(15,12,9,0)", duration: 0.45 });
    Flip.fit(big, thumb, { duration: reduced ? 0 : 0.55, ease: "power3.inOut", scale: true, onComplete: () => {
      thumb.style.visibility = ""; big.remove(); lb.hidden = true; gsap.set(lb, { clearProps: "backgroundColor,opacity,visibility" }); lenis.start(); btn.focus();
    } });
  };
  gms.forEach((g) => g.addEventListener("click", () => {
    if (open) return;
    const thumb = $<HTMLImageElement>("img", g);
    const big = new Image();
    big.alt = thumb.alt; big.decoding = "async";
    big.src = thumb.currentSrc || thumb.src; // sharp thumb shows instantly, full size swaps in when decoded
    const full = new Image(); full.src = g.dataset.full!;
    full.decode().then(() => { if (open?.big === big) big.src = full.src; }).catch(() => {});
    const [w, h] = IMG[g.dataset.full!] || [thumb.naturalWidth, thumb.naturalHeight];
    big.width = w; big.height = h;
    lb.hidden = false; lenis.stop();
    stage.append(big);
    open = { big, thumb, btn: g };
    gsap.fromTo(lb, { backgroundColor: "rgba(15,12,9,0)" }, { backgroundColor: "rgba(15,12,9,.9)", duration: 0.4 });
    const st = Flip.getState(big);
    Flip.fit(big, thumb, { scale: true });
    thumb.style.visibility = "hidden";
    Flip.to(st, { duration: reduced ? 0 : 0.7, ease: "expo.inOut", scale: true });
    $<HTMLButtonElement>("[data-lb-close]").focus();
  }));
  $("[data-lb-close]").addEventListener("click", close);
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target === stage) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  /* ---------- review wall: notes pinned at angles, swing on hover ---------- */
  const wall = $("[data-wall]");
  wall.innerHTML = REVIEWS.map((r, i) => `
    <figure class="rv" style="--r:${[-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5][i]}deg;--c:${["#fffaf0", "#ffe08a", "#fff", "#f6c9b8", "#cfe3c4", "#fffaf0", "#d9e6f7", "#ffe08a"][i]}" data-swing>
      <span class="rv__pin" aria-hidden="true"></span>
      <p class="rv__stars" aria-label="5 stars">★★★★★</p>
      <blockquote>${r.text}</blockquote>
      <figcaption><b>${r.name}</b><span>${r.trip} · ${r.date}</span></figcaption>
    </figure>`).join("");
  if (!reduced) {
    gsap.from($$(".rv", wall), { y: -160, rotate: () => gsap.utils.random(-25, 25), autoAlpha: 0, duration: 1.2, ease: "bounce.out", stagger: 0.09, scrollTrigger: { trigger: wall, start: "top 80%" } });
  }
}
