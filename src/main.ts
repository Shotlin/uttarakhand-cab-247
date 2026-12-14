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
  $$("details.faq").forEach((d) => d.addEventListener("toggle", () => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 120); }));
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
});
