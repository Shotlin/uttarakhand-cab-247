import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource-variable/geist-mono";
import "./style.css";
import "./scenes.css";
import "./pages.css";

import { $$, ScrollTrigger, initSplits, initReveals, initNumbers, marquee, bindCursor, openVeil, heroHeadline, lenis, initDrag, nextPaint } from "./core";
import { initDoodles } from "./doodles";
import { initNight } from "./night";

import { initMeasurement } from "./measurement";
import { initSearch } from "./search";
initSearch();
initMeasurement();
document.querySelectorAll<HTMLFormElement>("[data-quick]").forEach(form => {
  // Submit locally to the WhatsApp draft without collecting personal details in analytics.
  form.querySelector<HTMLButtonElement>("button")!.disabled = false;
  const day = form.querySelector<HTMLInputElement>("[name=date]")!;
  day.min = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  if (location.pathname.startsWith("/dehradun-airport-taxi"))
    form.querySelector<HTMLInputElement>("[name=from]")!.value = "Jolly Grant Airport";
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const message = form.dataset.quick
      ? [form.dataset.quick, ...Array.from(data, ([key, value]) => value ? key + ": " + value : "")].filter(Boolean).join("\n")
      : `Please quote ${data.get("from")} to ${data.get("to")} on ${data.get("date")} for ${data.get("pax")} travellers. Vehicle: ${data.get("vehicle")}. Please confirm availability and inclusions.`;
    document.dispatchEvent(new Event("booking:whatsapp"));
    window.open("https://wa.me/919258912169?text=" + encodeURIComponent(message), "_blank", "noopener");
  });
});

const page = document.body.dataset.page || "";

const shared = async () => {
  initReveals();
  initNumbers();
  initDrag();
  $$("[data-marquee]").forEach((t) => marquee(t, Number(t.dataset.marquee) || 60));
  await nextPaint();
  initNight();
  initDoodles();
  bindCursor();
  // opening an FAQ changes the page height: re-measure scroll scenes below it once it settles
  let t = 0;
  $$("details.faq, details.guide-more").forEach((d) => d.addEventListener("toggle", () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 120); }));
};

type Setup = () => void | (() => void) | Promise<() => void>;
const loaders: Record<string, () => Promise<{ default: Setup }>> = {
  home: () => import("./pages/home"),
  fleet: () => import("./pages/fleet"),
  tours: () => import("./pages/tours"),
  fares: () => import("./pages/fares"),
  stories: () => import("./pages/stories"),
  about: () => import("./pages/about"),
  book: () => import("./pages/book"),
  pay: () => import("./pages/pay"),
  paybooking: () => import("./pages/paybooking"),
  doc: () => import("./pages/doc"),
  site: () => import("./pages/site"),
  blog: () => import("./pages/blog"),
  post: () => import("./pages/post"),
};

(loaders[page] || loaders.home)().then(async m => {
  const onReveal = await m.default();
  await shared();
  await document.fonts.ready;
  await nextPaint();
  initSplits();
  await nextPaint();
  ScrollTrigger.refresh();
  await openVeil(() => {
    onReveal?.();
    heroHeadline(.05);
  });
  lenis.start();
  const target = document.getElementById(location.hash.slice(1));
  if (target && scrollY < 1) lenis.scrollTo(target, { immediate: true, offset: -104 });
}).catch(error => {
  console.error("Page enhancements unavailable", error);
  document.querySelector("[data-veil]")?.classList.add("is-gone");
  lenis.start();
});
