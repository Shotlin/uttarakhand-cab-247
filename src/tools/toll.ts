import { gsap, $, $$, reduced } from "../core";

/*
 * Same estimates as the original uttarakhand.cab toll calculator (ranges, not fixed prices).
 * Update the numbers here when NHAI revises rates (usually every April).
 */
type V = "car" | "suv";
const ROUTES = {
  expressway: { label: "Delhi–Dehradun Expressway", sub: "New 210 km access-controlled corridor (opened April 2026), ~2.5 hr", plazas: 5, note: "~5 toll plazas · FASTag only, no cash", toll: { car: [670, 700], suv: [1050, 1120] } },
  oldNH: { label: "Old NH Route (via Muzaffarnagar)", sub: "Traditional ~255 km highway route via Meerut & Roorkee", plazas: 2, note: "~2 toll plazas · FASTag (some cash lanes)", toll: { car: [210, 230], suv: [350, 380] } },
} as const;
type R = keyof typeof ROUTES;
const VEHICLES: [V, string, string][] = [["car", "Car / Sedan", "Dzire, Etios, similar"], ["suv", "SUV / MUV", "Ertiga, Innova, similar"]];
const CAB = `<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="4" y="10" width="56" height="20" rx="9" fill="#fff" stroke="#16120E" stroke-width="3"/><rect x="16" y="3" width="30" height="12" rx="5" fill="#A9D6E5" stroke="#16120E" stroke-width="2.5"/><rect x="4" y="19" width="56" height="4" fill="#F2661B"/><circle cx="17" cy="31" r="5" fill="#16120E"/><circle cx="47" cy="31" r="5" fill="#16120E"/></svg>`;

export function mountToll(host: HTMLElement) {
  host.innerHTML = `
  <div class="tool toll">
    <div class="tool__head"><p class="kicker">Delhi ↔ Dehradun</p><h2 class="tool__h">Toll estimator</h2></div>
    <div class="toll__road" aria-hidden="true">
      <svg viewBox="0 0 1000 140" preserveAspectRatio="none"><path class="toll__path" d="M0 96 C 160 40, 300 130, 500 80 S 840 30, 1000 70"/><path class="toll__dash" d="M0 96 C 160 40, 300 130, 500 80 S 840 30, 1000 70"/></svg>
      <div class="toll__gates"></div>
      <span class="toll__cab">${CAB}</span>
      <span class="toll__pin toll__pin--a">Delhi</span><span class="toll__pin toll__pin--b">Dehradun</span>
    </div>
    <fieldset class="tool__grp"><legend>Choose your route</legend><div class="tool__opts tool__opts--route">
      ${(Object.keys(ROUTES) as R[]).map((k, i) => `<label class="opt"><input type="radio" name="route" value="${k}" ${i ? "" : "checked"}/><span><b>${ROUTES[k].label}</b><small>${ROUTES[k].sub}</small><i>${ROUTES[k].note}</i></span></label>`).join("")}
    </div></fieldset>
    <div class="tool__row">
      <fieldset class="tool__grp"><legend>Vehicle type</legend><div class="tool__opts">
        ${VEHICLES.map(([k, l, e], i) => `<label class="opt opt--sm"><input type="radio" name="veh" value="${k}" ${i ? "" : "checked"}/><span><b>${l}</b><small>${e}</small></span></label>`).join("")}
      </div></fieldset>
      <fieldset class="tool__grp"><legend>Trip type</legend><div class="tool__opts">
        <label class="opt opt--sm"><input type="radio" name="trip" value="1" checked/><span><b>One way</b></span></label>
        <label class="opt opt--sm"><input type="radio" name="trip" value="2"/><span><b>Round trip</b></span></label>
      </div></fieldset>
    </div>
    <output class="toll__out" aria-live="polite">
      <span class="toll__lbl"></span>
      <span class="toll__amt">₹<b data-lo>0</b>–<b data-hi>0</b></span>
      <span class="toll__sub"></span>
    </output>
    <p class="tool__note">These are planning estimates, not fixed prices. India toll rates are revised periodically (usually every April), and the actual amount deducted from your FASTag is what you pay. Cash is no longer accepted at these plazas — an active FASTag is required.</p>
    <a class="btn btn--wa btn--big tool__cta magnetic" target="_blank" rel="noopener" data-cursor="Chat">Get a toll-inclusive cab quote</a>
    <p class="tool__fine">Book a cab and your driver handles every toll for you.</p>
  </div>`;

  const lo = $("[data-lo]", host), hi = $("[data-hi]", host), cta = $<HTMLAnchorElement>(".tool__cta", host);
  const gates = $(".toll__gates", host), cab = $(".toll__cab", host), path = $<SVGPathElement>(".toll__path", host);
  const val = { lo: 0, hi: 0 };
  let lastRoute = "";

  const render = () => {
    const route = ($<HTMLInputElement>('input[name="route"]:checked', host).value) as R;
    const veh = $<HTMLInputElement>('input[name="veh"]:checked', host).value as V;
    const mult = Number($<HTMLInputElement>('input[name="trip"]:checked', host).value);
    const r = ROUTES[route], [a, b] = r.toll[veh];
    const vl = VEHICLES.find((v) => v[0] === veh)![1];
    $(".toll__lbl", host).textContent = `Estimated toll ${mult === 2 ? "(round trip)" : "(one way)"}`;
    $(".toll__sub", host).textContent = `${r.label} · ${vl}`;
    cta.href = `https://wa.me/919258912169?text=${encodeURIComponent(`Hi, I want a Delhi-Dehradun cab quote (${r.label}, ${vl}, ${mult === 2 ? "round trip" : "one way"}).`)}`;
    const fmt = () => { lo.textContent = Math.round(val.lo).toLocaleString("en-IN"); hi.textContent = Math.round(val.hi).toLocaleString("en-IN"); };
    if (reduced) { val.lo = a * mult; val.hi = b * mult; fmt(); }
    else gsap.to(val, { lo: a * mult, hi: b * mult, duration: 0.9, ease: "expo.out", onUpdate: fmt });

    if (route !== lastRoute) {
      lastRoute = route;
      // one gate per toll plaza along the road; the cab drives through them
      gates.innerHTML = Array.from({ length: r.plazas }, (_, i) => `<i style="left:${((i + 1) / (r.plazas + 1)) * 100}%"><span>₹</span></i>`).join("");
      if (!reduced) {
        const gs = $$("i", gates);
        gsap.fromTo(gs, { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "back.out(2.5)", stagger: 0.08 });
        gsap.fromTo(cab, { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: 0, end: 0 } }, {
          motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: 0, end: 1 }, duration: 2.6, ease: "power1.inOut",
          onUpdate() { const p = this.progress(); gs.forEach((g, i) => g.classList.toggle("is-open", p > (i + 1) / (r.plazas + 1) - 0.04)); },
        });
      } else gsap.set(cab, { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], start: 1, end: 1 } });
    }
  };
  host.addEventListener("change", render);
  render();
}
