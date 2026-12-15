import { directions, matchFare, slugOf } from "./published";
import { gsap, $, $$, reduced } from "../core";
import pricing from "../../content/data/pricing.json";

/*
 * Route tools for the carried-over pages, all driven by content/data/pricing.json (the original site's fares):
 *   fares    → /taxi-rates       pick a route and a vehicle, see the fixed fare
 *   planner  → /route-planner    fare, distance, time, stops and best season for one route
 *   distance → /distance-guide   searchable distance chart for every route
 *   trip     → /plan-trip        days + travellers → vehicle and package suggestion
 */
type Fare = { sedan: number | null; suv: number | null; innova: number | null; tempo: number | null };
type Route = { slug: string; origin: string; destination: string; distanceKm: number; travelTime: string; fare: Fare; bestTimeToTravel: string; recommendedVehicle: string; pickupInfo: string; routeHighlights: string[] };
type Pkg = { key: string; name: string; duration: string; minDays: number; maxDays: number; sedanMin: number; sedanMax: number; suvMin: number; suvMax: number };

const routes = (pricing as unknown as { buildable: Route[] }).buildable;
const pkgs = Object.values((pricing as unknown as { packages: Record<string, Pkg> }).packages);
const WA = "https://wa.me/919258912169";
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const wa = (msg: string) => `${WA}?text=${encodeURIComponent(msg)}`;
const VEH: [keyof Fare, string, string][] = [["sedan", "Sedan", "Dzire / Aura · 4 seats"], ["suv", "SUV", "Ertiga · 6 seats"], ["innova", "Innova Crysta", "6–7 seats"], ["tempo", "Tempo Traveller", "10+ seats"]];
const published = directions.map(p => {
  const slug = slugOf(p.from, p.to);
  const detail = routes.find(r => r.slug === slug);
  return { slug, origin: p.from, destination: p.to, distanceKm: p.distance, travelTime: p.duration,
    fare: { sedan: p.sedan, suv: p.suv, innova: p.innova, tempo: detail?.fare.tempo ?? null },
    href: detail ? "/taxi/" + slug : "/taxi-rates?from=" + encodeURIComponent(p.from) + "&to=" + encodeURIComponent(p.to) };
}).sort((a,b) => a.origin.localeCompare(b.origin) || a.destination.localeCompare(b.destination));

const sorted = [...routes].sort((a, b) => a.origin.localeCompare(b.origin) || a.destination.localeCompare(b.destination));

const routeSelect = (options = sorted as Pick<Route, "slug" | "origin" | "destination">[], id = "rt") => `<label class="sel"><span>Route</span><select id="${id}">${options.map((r) => `<option value="${r.slug}">${esc(r.origin)} → ${esc(r.destination)}</option>`).join("")}</select></label>`;
const vehOpts = () => `<fieldset class="tool__grp"><legend>Vehicle</legend><div class="tool__opts">${VEH.map(([k, l, s], i) => `<label class="opt opt--sm"><input type="radio" name="veh" value="${k}" ${i ? "" : "checked"}/><span><b>${l}</b><small>${s}</small></span></label>`).join("")}</div></fieldset>`;

/** a small animated road between two pins; the cab drives it whenever the route changes */
const roadSvg = (a: string, b: string) => `
  <div class="toll__road rt__road" aria-hidden="true">
    <svg viewBox="0 0 1000 140" preserveAspectRatio="none"><path class="toll__path" d="M0 100 C 200 30, 320 130, 520 70 S 850 20, 1000 60"/><path class="toll__dash" d="M0 100 C 200 30, 320 130, 520 70 S 850 20, 1000 60"/></svg>
    <span class="toll__cab"><svg viewBox="0 0 64 40"><rect x="4" y="10" width="56" height="20" rx="9" fill="#fff" stroke="#16120E" stroke-width="3"/><rect x="16" y="3" width="30" height="12" rx="5" fill="#A9D6E5" stroke="#16120E" stroke-width="2.5"/><rect x="4" y="19" width="56" height="4" fill="#F2661B"/><circle cx="17" cy="31" r="5" fill="#16120E"/><circle cx="47" cy="31" r="5" fill="#16120E"/></svg></span>
    <span class="toll__pin toll__pin--a">${esc(a)}</span><span class="toll__pin toll__pin--b">${esc(b)}</span>
  </div>`;
function drive(host: HTMLElement) {
  const cab = $(".toll__cab", host), path = $<SVGPathElement>(".toll__path", host);
  if (!cab || !path) return;
  const m = (s: number, e: number) => ({ motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: s, end: e } });
  if (reduced) gsap.set(cab, m(1, 1));
  else gsap.fromTo(cab, m(0, 0), { ...m(0, 1), duration: 1.8, ease: "power2.inOut" });
}
const pins = (host: HTMLElement, r: Pick<Route, "origin" | "destination">) => { $(".toll__pin--a", host).textContent = r.origin; $(".toll__pin--b", host).textContent = r.destination; };
const count = (el: Element, to: number) => {
  const o = { v: parseInt((el.textContent || "0").replace(/\D/g, "")) || 0 };
  if (reduced) { el.textContent = to.toLocaleString("en-IN"); return; }
  gsap.to(o, { v: to, duration: 0.8, ease: "expo.out", overwrite: true, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-IN")) });
};
const find = (slug: string) => routes.find((r) => r.slug === slug) || routes[0];
const fromHash = () => { const s = location.hash.slice(1); return routes.some((r) => r.slug === s) ? s : ""; };

/* ---------- /taxi-rates ---------- */
export function mountFares(host: HTMLElement) {
  host.innerHTML = `<div class="tool">
    <div class="tool__head"><p class="kicker">Instant fare check</p><h2 class="tool__h">What does my route cost?</h2></div>
    ${roadSvg("From", "To")}
    ${routeSelect(published)}
    <button class="btn btn--ghost btn--sm" type="button" data-reverse>Swap direction</button>
    ${vehOpts()}
    <output class="toll__out" aria-live="polite"><span class="toll__lbl"></span><span class="toll__amt">₹<b data-v>0</b></span><span class="toll__sub"></span></output>
    <p class="tool__note">Fixed, one-way, all-inclusive: fuel, tolls, driver allowance and state taxes. Parking is extra at actuals. A quoted fare never changes at pickup.</p>
    <a class="btn btn--wa btn--big tool__cta magnetic" target="_blank" rel="noopener" data-cursor="Chat">Book this fare on WhatsApp</a>
  </div>`;
  const sel = $<HTMLSelectElement>("#rt", host), cta = $<HTMLAnchorElement>(".tool__cta", host);
  const params = new URLSearchParams(location.search);
  const from = params.get("from")?.trim() || "";
  const to = params.get("to")?.trim() || "";
  const pair = matchFare(from, to);
  const request = params.has("from") || params.has("to");
  const slug = request ? (pair ? slugOf(pair.from, pair.to) : "") : fromHash() || "dehradun-to-mussoorie";
  if (!slug) sel.prepend(new Option("Choose a published route", ""));
  sel.value = slug;
  const render = (routeChanged = true) => {
    const r = published.find(item => item.slug === sel.value);
    $<HTMLButtonElement>("[data-reverse]", host).disabled = !r || !matchFare(r.destination, r.origin);
    if (!r) {
      $(".toll__lbl", host).textContent = "Route on request";
      $(".toll__pin--a", host).textContent = "From";
      $(".toll__pin--b", host).textContent = "To";
      $(".toll__amt", host).textContent = "Ask us";
      $(".toll__sub", host).textContent = [from || "Pickup", to || "Destination"].join(" → ") + " · Confirm the fare with our team.";
      cta.textContent = "Request a quote";
      cta.href = wa("Please confirm a taxi fare from " + (from || "my pickup") + " to " + (to || "my destination"));
      return;
    }
    cta.textContent = "Book this fare on WhatsApp";
    const k = $<HTMLInputElement>('input[name="veh"]:checked', host).value as keyof Fare;
    const name = VEH.find((x) => x[0] === k)![1], price = r.fare[k];
    $(".toll__lbl", host).textContent = price ? `${name} · one way` : `${name} · on request`;
    $(".toll__sub", host).textContent = `${r.origin} → ${r.destination} · ${r.distanceKm} km · ${r.travelTime}`;
    if (price) { $(".toll__amt", host).innerHTML = `₹<b data-v></b>`; count($("[data-v]", host), price); } else $(".toll__amt", host).innerHTML = `<b>Quote</b>`;
    cta.href = wa(`Hi, I want to book a ${name} from ${r.origin} to ${r.destination}. ${price ? "Published fare " + inr(price) : "Please confirm the fare"}.`);
    if (routeChanged) { pins(host, r); drive(host); }
  };
  host.addEventListener("change", (e) => render((e.target as HTMLElement).id === "rt"));
  $("[data-reverse]", host).addEventListener("click", () => {
    const r = published.find(item => item.slug === sel.value);
    if (!r || !matchFare(r.destination, r.origin)) return;
    sel.value = slugOf(r.destination, r.origin);
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  });
  sel.addEventListener("change", () => {
    const r = published.find(item => item.slug === sel.value);
    if (!r) return;
    params.set("from", r.origin);
    params.set("to", r.destination);
    history.replaceState(null, "", "?" + params);
  });
  render();
}

/* ---------- /route-planner ---------- */
export function mountPlanner(host: HTMLElement) {
  host.innerHTML = `<div class="tool">
    <div class="tool__head"><p class="kicker">Route planner</p><h2 class="tool__h">Pick a route, see everything.</h2></div>
    ${roadSvg("From", "To")}
    ${routeSelect()}${vehOpts()}
    <div class="rt__stats">
      <div><b data-km>0</b><span>km</span></div><div><b data-time></b><span>drive time</span></div><div><b class="rt__fare"></b><span>fixed fare</span></div>
    </div>
    <div class="rt__cols">
      <div><h3>Places to stop</h3><ul class="rt__list" data-hl></ul></div>
      <div><h3>Best time to go</h3><p data-best></p><h3>Pickup</h3><p data-pick></p></div>
    </div>
    <div class="rt__acts"><a class="btn btn--wa btn--big magnetic" data-wa target="_blank" rel="noopener" data-cursor="Chat">Book on WhatsApp</a><a class="btn btn--ghost" data-page>Open route page</a></div>
  </div>`;
  const sel = $<HTMLSelectElement>("#rt", host);
  const render = (routeChanged = true) => {
    const r = find(sel.value), k = $<HTMLInputElement>('input[name="veh"]:checked', host).value as keyof Fare, name = VEH.find((x) => x[0] === k)![1], price = r.fare[k];
    count($("[data-km]", host), r.distanceKm);
    $("[data-time]", host).textContent = r.travelTime.replace(/\s*hours?/i, " hr");
    $(".rt__fare", host).textContent = price ? inr(price) : "Quote";
    $("[data-hl]", host).innerHTML = r.routeHighlights.map((h) => `<li>${esc(h)}</li>`).join("");
    $("[data-best]", host).textContent = r.bestTimeToTravel;
    $("[data-pick]", host).textContent = r.pickupInfo;
    $<HTMLAnchorElement>("[data-wa]", host).href = wa(`Hi, I want to book a ${name} from ${r.origin} to ${r.destination}.`);
    $<HTMLAnchorElement>("[data-page]", host).href = `/taxi/${r.slug}`;
    if (routeChanged) { pins(host, r); drive(host); gsap.from($$(".rt__list li", host), { x: -24, autoAlpha: 0, stagger: 0.07, duration: 0.5, ease: "power3.out" }); }
  };
  host.addEventListener("change", (e) => render((e.target as HTMLElement).id === "rt"));
  const h = fromHash(); if (h) sel.value = h;
  render();
}

/* ---------- /distance-guide ---------- */
export function mountDistance(host: HTMLElement) {
  const maxKm = Math.max(...published.map((r) => r.distanceKm));
  host.innerHTML = `<div class="tool">
    <div class="tool__head"><p class="kicker">Distance chart</p><h2 class="tool__h">How far is it?</h2></div>
    <label class="sel"><span>Search a town</span><input type="search" id="dq" placeholder="Try Kedarnath, Nainital, Delhi…" autocomplete="off"/></label>
    <div class="tool__opts tool__opts--3" role="group" aria-label="Sort"><label class="opt opt--sm"><input type="radio" name="sort" value="name" checked/><span><b>A–Z</b></span></label><label class="opt opt--sm"><input type="radio" name="sort" value="near"/><span><b>Nearest first</b></span></label><label class="opt opt--sm"><input type="radio" name="sort" value="far"/><span><b>Farthest first</b></span></label></div>
    <ul class="dist" aria-live="polite"></ul>
    <p class="tool__note" data-total></p>
  </div>`;
  const list = $(".dist", host), q = $<HTMLInputElement>("#dq", host);
  const render = () => {
    const t = q.value.trim().toLowerCase(), by = $<HTMLInputElement>('input[name="sort"]:checked', host).value;
    const rows = published.filter((r) => !t || `${r.origin} ${r.destination}`.toLowerCase().includes(t)).sort((a, b) => by === "near" ? a.distanceKm - b.distanceKm : by === "far" ? b.distanceKm - a.distanceKm : 0);
    list.innerHTML = rows.map((r) => `<li><a href="${esc(r.href)}"><span class="dist__n">${esc(r.origin)} <i>→</i> ${esc(r.destination)}</span><span class="dist__bar"><em style="--w:${(r.distanceKm / maxKm * 100).toFixed(1)}%"></em></span><b>${r.distanceKm} km</b><small>${esc(r.travelTime)}</small></a></li>`).join("") || `<li class="dist__none">No route matches “${esc(q.value)}”. Message us on WhatsApp for a custom quote.</li>`;
    $("[data-total]", host).textContent = `${rows.length} of ${published.length} published directions. Distances are road kilometres; mountain drive times depend on traffic and weather.`;
    if (!reduced) gsap.fromTo($$(".dist__bar em", list), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.out", stagger: 0.015, transformOrigin: "left" });
  };
  host.addEventListener("input", render); host.addEventListener("change", render);
  render();
}

/* ---------- /plan-trip ---------- */
/* the old site's AI trip assistant: same /api/chat contract (messages, conversationId, sourcePage, context) */
const STARTERS = ["Plan a 5-day Char Dham itinerary", "Best time to visit Rishikesh?", "What's the fare for a Nainital family trip?", "How to reach Chopta from Dehradun?"];
type Msg = { role: "user" | "assistant"; content: string };
function chat(box: HTMLElement) {
  box.innerHTML = `<div class="tool chat">
    <div class="tool__head"><p class="kicker">AI trip assistant</p><h2 class="tool__h">Ask anything about your trip.</h2></div>
    <ol class="chat__log" aria-live="polite"><li class="chat__m chat__m--a"><p>Ask about an itinerary, a route fare, or the best time to visit somewhere. Try one:</p></li></ol>
    <div class="chat__chips">${STARTERS.map((t) => `<button type="button" class="chip chat__chip">${esc(t)}</button>`).join("")}</div>
    <form class="chat__form"><label class="sr-only" for="chat-in">Your question</label><input id="chat-in" maxlength="2500" autocomplete="off" placeholder="e.g. Dehradun to Kedarnath for 4 people in May" /><button class="btn magnetic" type="submit">Ask</button></form>
    <p class="tool__fine">Answers use our real fares. For a confirmed booking, <a href="${WA}" target="_blank" rel="noopener">WhatsApp us</a>.</p>
  </div>`;
  const log = $(".chat__log", box), form = $<HTMLFormElement>(".chat__form", box), input = $<HTMLInputElement>("#chat-in", box), btn = $<HTMLButtonElement>("button[type=submit]", box);
  const msgs: Msg[] = [];
  let conversationId = "", context: unknown, busy = false;
  const fmt = (t: string) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(https?:\/\/[^\s<]+|\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)(?=[\s).,]|$)/g, (u) => `<a href="${u}">${u}</a>`).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  const add = (cls: string, html: string) => { const li = document.createElement("li"); li.className = "chat__m " + cls; li.innerHTML = html; log.append(li); log.scrollTop = log.scrollHeight; if (!reduced) gsap.from(li, { y: 16, autoAlpha: 0, duration: 0.45, ease: "back.out(1.6)" }); return li; };
  const fail = (msg: string, text: string) => add("chat__m--a chat__m--err", `<p>${esc(msg)}</p><p><a class="btn btn--wa btn--sm" href="${wa(`Hi, ${text}`)}" target="_blank" rel="noopener">Ask on WhatsApp</a></p>`);
  async function ask(text: string) {
    text = text.trim();
    if (!text || busy) return;
    busy = true; btn.disabled = true; input.value = "";
    msgs.push({ role: "user", content: text });
    add("chat__m--u", `<p>${esc(text)}</p>`);
    const wait = add("chat__m--a chat__m--wait", "<p><i></i><i></i><i></i></p>");
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(65000),
        body: JSON.stringify({ messages: msgs.slice(-32), conversationId: conversationId || undefined, sourcePage: location.pathname, ...(context ? { context } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (d.conversationId) conversationId = d.conversationId;
      if (d.updatedContext) context = d.updatedContext;
      wait.hidden = true;
      if (!r.ok || !d.reply) { msgs.length -= 1; fail(d.error || "The assistant is unavailable right now.", text); return; }
      const reply = String(d.reply).replace(/<!--LEAD:\{[\s\S]*?\}-->/, "").trim();
      msgs.push({ role: "assistant", content: reply });
      add("chat__m--a", fmt(reply));
    } catch { wait.hidden = true; msgs.length -= 1; fail("The assistant didn’t answer in time.", text); }
    finally { busy = false; btn.disabled = false; }
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); void ask(input.value); });
  $$(".chat__chip", box).forEach((c) => c.addEventListener("click", () => void ask(c.textContent || "")));
}

export function mountTrip(host: HTMLElement) {
  const days = [1, 2, 3, 4, 5, 6, 7, 10];
  const chatBox = document.createElement("div");
  host.before(chatBox);
  chat(chatBox);
  host.innerHTML = `<div class="tool">
    <div class="tool__head"><p class="kicker">Trip builder</p><h2 class="tool__h">Tell us the trip, get a quote.</h2></div>
    <div class="tool__row">
      <label class="sel"><span>Travellers</span><input type="number" id="pp" min="1" max="30" value="4" inputmode="numeric"/></label>
      <label class="sel"><span>Days</span><select id="dy">${days.map((d) => `<option value="${d}"${d === 5 ? " selected" : ""}>${d} day${d > 1 ? "s" : ""}</option>`).join("")}</select></label>
    </div>
    <output class="trip__out" aria-live="polite"></output>
    <p class="tool__note">Packages show the original fixed rates. Tell us your dates and pickup city and we confirm the final fare in one message, with nothing added later.</p>
    <a class="btn btn--wa btn--big tool__cta magnetic" target="_blank" rel="noopener" data-cursor="Chat">Send this plan on WhatsApp</a>
  </div>`;
  const out = $(".trip__out", host), cta = $<HTMLAnchorElement>(".tool__cta", host);
  const render = () => {
    const p = Math.max(1, Math.min(30, Number($<HTMLInputElement>("#pp", host).value) || 1)), d = Number($<HTMLSelectElement>("#dy", host).value);
    const veh = p <= 4 ? "Sedan" : p <= 6 ? "SUV (Ertiga)" : p <= 7 ? "Innova Crysta" : p <= 12 ? "Tempo Traveller" : "Group transport";
    const key = p <= 4 ? "sedan" : "suv";
    const fit = pkgs.filter((x) => d >= x.minDays && d <= x.maxDays).sort((a, b) => Math.abs(a.minDays - d) - Math.abs(b.minDays - d)).slice(0, 3);
    const alt = fit.length ? fit : [...pkgs].sort((a, b) => Math.abs(a.minDays - d) - Math.abs(b.minDays - d)).slice(0, 2);
    out.innerHTML = `<p class="trip__veh"><span>Best fit</span><b>${veh}</b>${p > 7 ? "<small>Please confirm seating, luggage and the number of vehicles with our team.</small>" : ""}</p>
      <ul class="trip__pk">${alt.map((x) => { const lo = x[`${key}Min` as "sedanMin"], hi = x[`${key}Max` as "sedanMax"]; return `<li><b>${esc(x.name)}</b><span>${esc(x.duration)}</span><em>${p > 6 || !lo || !hi ? "Quote on request" : lo === hi ? inr(lo) : inr(lo) + " – " + inr(hi)}</em></li>`; }).join("")}</ul>`;
    cta.href = wa(`Hi, I'm planning a ${d}-day Uttarakhand trip for ${p} traveller${p > 1 ? "s" : ""}. Suggested vehicle: ${veh}. Please share a fixed-fare quote.`);
    if (!reduced) gsap.from($$(".trip__pk li", out), { y: 24, autoAlpha: 0, rotate: (i) => (i % 2 ? 2 : -2), stagger: 0.08, duration: 0.6, ease: "back.out(1.8)" });
  };
  host.addEventListener("input", render); render();
}
