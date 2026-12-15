import { gsap, $, $$, reduced, lenis } from "../core";
import { ROUTES, FLEET, wa } from "../data";

const STOPS = [2, 34, 66, 98];
const BURST = ["st-sun", "st-pin", "st-chai", "st-peak", "st-heli", "st-pines", "st-compass", "st-bell"];

export default function book() {
  const form = $<HTMLFormElement>("[data-wiz]");
  const steps = $$("[data-step]", form);
  const back = $<HTMLButtonElement>("[data-back]"), next = $<HTMLButtonElement>("[data-next]"), send = $<HTMLButtonElement>("[data-send]");
  const err = $("[data-err]"), car = $("[data-bk-car]"), ticket = $("[data-ticket]");
  let cur = 0, pax = 2, veh = "";

  /* places for the datalist */
  $("[data-places]").innerHTML = [...new Set(ROUTES.flatMap((r) => [r[0], r[1]]))].sort().map((p) => `<option value="${p}"></option>`).join("");
  const date = $<HTMLInputElement>("[name=date]", form);
  date.min = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

  /* passengers + vehicle suggestion */
  const out = $("[data-pax-n]"), vehs = $("[data-vehs]"), bags = $<HTMLInputElement>("[name=bags]", form);
  const fits = (v: (typeof FLEET)[number]) => v.seats >= pax + (bags.checked && pax >= v.seats - 1 ? 1 : 0);
  const renderVehs = () => {
    out.textContent = String(pax);
    const ok = FLEET.filter(fits);
    if (!ok.find((v) => v.name === veh)) veh = ok[0]?.name || FLEET[FLEET.length - 1].name;
    vehs.innerHTML = FLEET.map((v) => `<button type="button" role="radio" class="vc ${fits(v) ? "" : "is-no"}" aria-checked="${v.name === veh}" ${fits(v) ? "" : "disabled"} data-n="${v.name}"><img src="${v.img}" alt="" /><b>${v.name}</b><small>${v.pax}</small>${v.name === ok[0]?.name ? '<span class="sticker vc__best">best fit</span>' : ""}</button>`).join("");
    $$<HTMLButtonElement>(".vc", vehs).forEach((b) => b.addEventListener("click", () => { veh = b.dataset.n!; renderVehs(); }));
    if (!reduced) gsap.from($$(".vc:not(.is-no)", vehs), { y: 16, duration: 0.4, stagger: 0.04, ease: "back.out(2)" });
  };
  const bump = (d: number) => {
    pax = Math.min(12, Math.max(1, pax + d));
    if (!reduced) gsap.fromTo(out, { yPercent: d > 0 ? 60 : -60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.35, ease: "back.out(2)" });
    renderVehs();
  };
  $("[data-pax-up]").addEventListener("click", () => bump(1));
  $("[data-pax-dn]").addEventListener("click", () => bump(-1));
  bags.addEventListener("change", renderVehs);
  renderVehs();

  /* trip type stickers hop when picked */
  $$<HTMLInputElement>("[name=type]", form).forEach((r) => r.addEventListener("change", () => {
    if (!reduced) gsap.fromTo($("img", r.parentElement!), { y: 0, rotate: 0 }, { keyframes: { y: [-22, 0], rotate: [-14, 6, 0], scale: [1.2, 1] }, duration: 0.6, ease: "power2.out" });
  }));

  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() || "";
  const data = () => ({ type: ($<HTMLInputElement>("[name=type]:checked", form))?.value || "", from: val("from"), to: val("to"), date: val("date"), time: val("time"), name: val("name"), notes: val("notes") });
  const fmtDate = (d: string) => (d ? new Date(d + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

  const renderTicket = () => {
    const d = data();
    const safe = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    d.from = safe(d.from);
    d.to = safe(d.to);
    d.name = safe(d.name);
    ticket.innerHTML = `
      <div class="ticket__main">
        <p class="ticket__brand">UTTARAKHAND CAB 24/7 · <span>boarding pass</span></p>
        <div class="ticket__route"><div><small>From</small><b>${d.from || "—"}</b></div><svg viewBox="0 0 60 20" aria-hidden="true"><path d="M2 10h48M44 4l7 6-7 6"/></svg><div><small>To</small><b>${d.to || "—"}</b></div></div>
        <div class="ticket__row"><div><small>Date</small><b>${fmtDate(d.date)}</b></div><div><small>Time</small><b>${d.time || "—"}</b></div><div><small>Guests</small><b>${pax}</b></div></div>
        <div class="ticket__row"><div><small>Trip</small><b>${d.type}</b></div><div><small>Vehicle</small><b>${veh}</b></div></div>
      </div>
      <div class="ticket__stub"><small>Passenger</small><b>${d.name || "You"}</b><span class="ticket__code" aria-hidden="true"></span></div>`;
  };

  const validate = () => {
    const d = data();
    if (cur === 1) {
      if (!d.from) return "Where should we pick you up?";
      if (!d.to) return "Where are you headed?";
      if (!d.date || !date.validity.valid) return "Pick a travel date.";
    }
    if (cur === 3 && !d.name) return "What name should the driver ask for?";
    return "";
  };

  const go = (n: number) => {
    const prev = steps[cur], nextEl = steps[n], dir = n > cur ? 1 : -1;
    cur = n;
    if (n === 3) renderTicket();
    back.hidden = n === 0; next.hidden = n === 3; send.hidden = n !== 3;
    err.textContent = "";
    // drive the car to the next stop, a little skid and dust
    gsap.to(car, { left: `${STOPS[n]}%`, duration: reduced ? 0 : 1.1, ease: "power3.inOut", scaleX: dir < 0 ? -1 : 1 });
    if (!reduced) gsap.fromTo(car, { rotate: 0 }, { keyframes: { rotate: [dir * -6, dir * 4, 0] }, duration: 1.1 });
    $$(".bk__stop").forEach((s, i) => s.classList.toggle("is-on", i <= n));
    if (reduced) { prev.classList.remove("is-on"); nextEl.classList.add("is-on"); return; }
    gsap.to(prev, { xPercent: -30 * dir, autoAlpha: 0, rotate: -3 * dir, duration: 0.35, ease: "power2.in", onComplete: () => {
      prev.classList.remove("is-on"); gsap.set(prev, { clearProps: "all" });
      nextEl.classList.add("is-on");
      gsap.fromTo(nextEl, { xPercent: 30 * dir, autoAlpha: 0, rotate: 3 * dir }, { xPercent: 0, autoAlpha: 1, rotate: 0, duration: 0.7, ease: "back.out(1.4)" });
      if (n === 3) gsap.from(".ticket", { y: 60, rotate: -6, autoAlpha: 0, duration: 0.9, ease: "back.out(1.6)", delay: 0.2 });
      const f = nextEl.querySelector<HTMLElement>("input:not([type=radio]):not([type=checkbox]), button");
      f?.focus({ preventScroll: true });
      lenis.scrollTo(form, { offset: -160 });
    } });
  };
  back.hidden = true;
  $$(".bk__stop")[0].classList.add("is-on");
  next.addEventListener("click", () => {
    const e = validate();
    if (e) { err.textContent = e; if (!reduced) gsap.fromTo(err, { x: -10 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.3)" }); return; }
    go(cur + 1);
  });
  back.addEventListener("click", () => go(cur - 1));
  form.addEventListener("input", () => { if (cur === 3) renderTicket(); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (cur !== 3) { next.click(); return; }
    const er = validate();
    if (er) { err.textContent = er; return; }
    const d = data();
    const msg = [
      "Hi Uttarakhand Cab 24/7, I'd like a quote:",
      `• Trip: ${d.type}`,
      `• From: ${d.from}`,
      `• To: ${d.to}`,
      `• Date: ${fmtDate(d.date)}${d.time ? " at " + d.time : ""}`,
      `• Passengers: ${pax}${bags.checked ? " (lots of luggage)" : ""}`,
      `• Vehicle: ${veh}`,
      `• Name: ${d.name}`,
      d.notes ? `• Notes: ${d.notes}` : "",
    ].filter(Boolean).join("\n");
    document.dispatchEvent(new Event("booking:whatsapp"));
    window.open(wa(msg), "_blank", "noopener");
    if (reduced) return;
    // sticker confetti burst from the button
    const r = send.getBoundingClientRect();
    for (let i = 0; i < 18; i++) {
      const s = document.createElement("img");
      s.src = `/img/gen/${BURST[i % BURST.length]}.webp`; s.alt = ""; s.className = "burst";
      document.body.append(s);
      gsap.set(s, { left: r.left + r.width / 2, top: r.top + r.height / 2, xPercent: -50, yPercent: -50, scale: 0.2 });
      gsap.to(s, { x: gsap.utils.random(-380, 380), y: gsap.utils.random(-420, -120), rotate: gsap.utils.random(-260, 260), scale: gsap.utils.random(0.6, 1.1), duration: 0.9, ease: "power3.out" });
      gsap.to(s, { y: "+=600", autoAlpha: 0, duration: 1.2, ease: "power2.in", delay: 0.9, onComplete: () => s.remove() });
    }
    gsap.to(car, { left: "112%", duration: 1.2, ease: "power3.in" });
    gsap.to(car, { left: `${STOPS[3]}%`, duration: 0, delay: 2.4 });
  });
}
