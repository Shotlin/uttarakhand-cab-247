import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource-variable/geist-mono";
import "./style.css";
import "./scenes.css";
import "./pages.css";

import { $$, ScrollTrigger, initSplits, initReveals, initNumbers, marquee, bindCursor, openVeil, heroHeadline, lenis, initDrag } from "./core";
import { initDoodles } from "./doodles";
import { initNight } from "./night";

const page = document.body.dataset.page || "";

const shared = () => {
  initReveals();
  initNumbers();
  initDrag();
  $$("[data-marquee]").forEach((t) => marquee(t, Number(t.dataset.marquee) || 60));
  initNight();
  initDoodles();
  bindCursor();
  // opening an FAQ changes the page height: re-measure scroll scenes below it once it settles
  let t = 0;
  $$("details.faq").forEach((d) => d.addEventListener("toggle", () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 120); }));
  ScrollTrigger.refresh();
};

document.fonts.ready.then(() => { initSplits(); ScrollTrigger.refresh(); });

const loaders: Record<string, () => Promise<{ default: () => void }>> = {
  home: () => import("./pages/home"),
  fleet: () => import("./pages/fleet"),
  tours: () => import("./pages/tours"),
  fares: () => import("./pages/fares"),
  stories: () => import("./pages/stories"),
  about: () => import("./pages/about"),
  book: () => import("./pages/book"),
};

(loaders[page] || loaders.home)().then((m) => {
  m.default();
  shared();
  if (page !== "home") {
    document.fonts.ready.then(() => {
      openVeil(() => heroHeadline(0.05)).then(() => lenis.start());
    });
  }
});
