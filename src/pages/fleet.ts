import { gsap, ScrollTrigger, $, $$, reduced, onceVisible, slap } from "../core";
import { FLEET, wa, inr } from "../data";

function pick(pax: number, bags: boolean) {
  if (pax <= 4 && !bags) return "sedan";
  if (pax <= 6 && !(bags && pax > 4)) return "ertiga";
  if (pax <= 7 && !(bags && pax >= 6)) return "crysta";
  return "tempo";
}

export default function fleet() {
  /* ---------- picker ---------- */
  const range = $<HTMLInputElement>("[data-pax]"), out = $("[data-pax-out]"), seats = $("[data-seats]"), bags = $<HTMLInputElement>("[data-bags]"), card = $("[data-pick-card]");
  seats.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
  const seatEls = $$("i", seats);
  let cur = "";
  const render = () => {
    const n = Number(range.value);
    out.textContent = String(n);
    range.style.setProperty("--p", `${((n - 1) / 11) * 100}%`);
    seatEls.forEach((s, i) => {
      const on = i < n;
      if (on !== s.classList.contains("is-on")) { s.classList.toggle("is-on", on); if (!reduced) gsap.fromTo(s, { scale: on ? 0.4 : 1.2 }, { scale: 1, duration: 0.5, ease: "back.out(3)" }); }
    });
    const id = pick(n, bags.checked);
    if (id === cur) return;
    cur = id;
    const v = FLEET.find((f) => f.id === id)!;
    const old = card.firstElementChild as HTMLElement | null;
    const el = document.createElement("article");
    el.className = "pick";
    el.innerHTML = `<span class="sticker pick__tag" style="--rot:-5deg">We'd send</span><img src="${v.img}" alt="${v.name}" /><div class="pick__txt"><h2>${v.name}</h2><p>${v.pax} · ${v.best}</p><a class="btn btn--sm" href="${wa(`Hi, we are ${n} passengers${bags.checked ? " with lots of luggage" : ""}. Please quote for the ${v.name}.`)}" target="_blank" rel="noopener">Quote the ${v.name}</a></div>`;
    card.append(el);
    if (reduced) { old?.remove(); return; }
    if (old) gsap.to(old, { xPercent: -120, rotate: -12, autoAlpha: 0, duration: 0.5, ease: "power3.in", onComplete: () => old.remove() });
    gsap.fromTo(el, { xPercent: 120, rotate: 10, autoAlpha: 0 }, { xPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.9, ease: "back.out(1.6)", delay: old ? 0.2 : 0.8 });
    gsap.fromTo($("img", el), { x: 140, skewX: -12 }, { x: 0, skewX: 0, duration: 1, ease: "expo.out", delay: old ? 0.3 : 0.9 });
  };
  range.addEventListener("input", render);
  bags.addEventListener("change", render);
  render();

  /* ---------- vehicle spreads ---------- */
  const host = $("[data-vehicles]");
  host.innerHTML = FLEET.map((v, i) => `
    <section class="veh ${i % 2 ? "veh--r" : ""} torn" style="--bg:${["#f4ebdc", "#efe2c9", "#f4ebdc", "#efe2c9", "#f4ebdc"][i]}" id="${v.id}">
      <div class="veh__big" aria-hidden="true"><span class="veh__big-o">${v.name.split(" ")[0].toUpperCase()}</span><span class="veh__big-f">${v.name.split(" ")[0].toUpperCase()}</span></div>
      <div class="wrap veh__grid">
        <div class="veh__gal" data-gal><i class="veh__sweep" aria-hidden="true"></i>
          <img src="${v.img}" alt="${v.name} exterior" loading="lazy" />
          <img src="${v.road}" alt="${v.name} on the road" loading="lazy" />
          <img src="${v.inside}" alt="${v.name} interior" loading="lazy" />
          <span class="veh__count" data-gal-n>01 / 03</span>
        </div>
        <div class="veh__info">
          <span class="veh__n">0${i + 1}</span>
          <span class="sticker veh__tag" style="--rot:${i % 2 ? 3 : -3}deg" data-tag>${v.tag}</span>
          <h2 class="h2 split">${v.name}</h2>
          <p class="veh__model">${v.model}</p>
          <ul class="veh__specs" data-specs>
            <li><span>Passengers</span><b>${v.pax}</b></li>
            <li><span>Suitcases</span><b>${"🧳".repeat(Math.min(v.bags, 5))}${v.bags > 5 ? " + roof carrier" : ""}</b></li>
            <li><span>Best for</span><b>${v.best}</b></li>
            <li><span>Sample fare</span><b>${v.sample[1] ? `${v.sample[0]}: <i data-odo="${v.sample[1]}" data-prefix="₹">${inr(v.sample[1])}</i>` : `${v.sample[0]}: quote on WhatsApp`}</b></li>
          </ul>
          <a class="btn btn--big magnetic" href="${wa(`Hi, I'd like to book the ${v.name}.`)}" target="_blank" rel="noopener" data-cursor="Book">Book the ${v.name}</a>
        </div>
        <img class="stk veh__st" src="${v.sticker}" alt="" />
      </div>
    </section>`).join("");

  $$(".veh").forEach((sec) => {
    const imgs = $$("[data-gal] img", sec), n = $("[data-gal-n]", sec);
    if (!reduced) {
      // the giant outlined model name fills with orange and slides against the scroll
      const flip = sec.classList.contains("veh--r");
      gsap.fromTo($(".veh__big-f", sec), { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: sec, start: "top 70%", end: "center 40%", scrub: true } });
      gsap.fromTo($(".veh__big", sec), { xPercent: flip ? -12 : 12 }, { xPercent: flip ? 8 : -8, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: true } });
      // headlights sweep across the photo when the spread arrives
      gsap.fromTo($(".veh__sweep", sec), { xPercent: -120, autoAlpha: 1 }, { xPercent: 260, duration: 1.4, ease: "power2.inOut", scrollTrigger: { trigger: sec, start: "top 55%", toggleActions: "play none none none" } });
      // each photo wipes in over the last as you scroll through the spread
      gsap.set(imgs.slice(1), { clipPath: "inset(0% 0% 0% 100% round 22px)" });
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: "top 40%", end: "bottom 60%", scrub: 0.8, onUpdate: (s) => (n.textContent = `0${Math.min(3, 1 + Math.floor(s.progress * 3))} / 03`) } });
      imgs.slice(1).forEach((im, k) => tl.to(im, { clipPath: "inset(0% 0% 0% 0% round 22px)", ease: "power2.inOut", duration: 1 }, k * 1.2));
      gsap.from($$("[data-specs] li", sec), { x: 60, autoAlpha: 0, duration: 0.9, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: sec, start: "top 60%" } });
      gsap.from($("[data-gal]", sec), { rotate: sec.classList.contains("veh--r") ? 6 : -6, y: 120, scale: 0.9, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: sec, start: "top 80%" } });
      gsap.fromTo($(".veh__st", sec), { x: -200, rotate: -20 }, { x: 200, rotate: 15, ease: "none", scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: true } });
      const tag = $("[data-tag]", sec); gsap.set(tag, { autoAlpha: 0 }); onceVisible(tag, () => slap(tag));
    }
  });

  /* ---------- capacity bar race ---------- */
  const bars = $("[data-bars]");
  bars.innerHTML = FLEET.map((v) => `<div class="bar"><img src="${v.sticker}" alt="" /><span class="bar__n">${v.name}</span><div class="bar__t"><i style="--w:${(v.seats / 12) * 100}%"></i></div><b>${v.id === "crysta" ? "6–7" : v.id === "tempo" ? "8–12" : v.id === "urbania" ? "up to 12" : "up to " + v.seats}</b></div>`).join("");
  if (!reduced) {
    onceVisible(bars, () => {
      $$(".bar", bars).forEach((b, i) => {
        const fill = $(".bar__t i", b), img = $("img", b);
        gsap.fromTo(fill, { width: "0%" }, { width: getComputedStyle(fill).getPropertyValue("--w"), duration: 1.6, ease: "power3.out", delay: i * 0.12 });
        gsap.fromTo(img, { left: "0%" }, { left: `calc(${getComputedStyle(fill).getPropertyValue("--w")} * 0.72 + 110px)`, duration: 1.6, ease: "power3.out", delay: i * 0.12 });
      });
    });
  }
  ScrollTrigger.refresh();
}
