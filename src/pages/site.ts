import "./blog.css";
import "../tools/tools.css";
import { gsap, $, $$, reduced } from "../core";
import post from "./post";

/** every page carried over from the original site: the article behaviour of a blog post, plus a wavy road hero */
export default function site() {
  post();
  const season = document.querySelector<HTMLElement>("[data-season]");
  if (season) import("../tools/season").then(m => m.mountSeason(season));
  const tool = $("[data-tool]");
  if (tool) {
    const kind = tool.dataset.tool;
    if (kind === "toll") import("../tools/toll").then((m) => m.mountToll(tool));
    if (kind === "roads") import("../tools/roads").then((m) => m.mountRoads(tool));
    const rt = { fares: "mountFares", planner: "mountPlanner", distance: "mountDistance", trip: "mountTrip" } as const;
    if (kind && kind in rt) import("../tools/routes").then((m) => m[rt[kind as keyof typeof rt]](tool));
  }

  // fare and distance numbers count up through the shared [data-count] handler
  const tickets = $$(".fticket");
  const path = $<SVGPathElement>(".site__roadpath"), dash = $<SVGPathElement>(".site__dash"), cab = $(".site__cab");

  return () => {
    if (reduced) { if (path && cab) gsap.set(cab, { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], start: 0.62, end: 0.62 } }); return; }
    if (path && cab) {
      gsap.from([path, dash], { drawSVG: "0%", duration: 1.8, ease: "power2.inOut" });
      // the cab drives in along the road, then keeps rolling as you scroll
      gsap.fromTo(cab, { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: 0, end: 0 } },
        { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: 0, end: 0.62 }, duration: 2.2, ease: "power2.out", delay: 0.3 });
      gsap.to(cab, { motionPath: { path, align: path, alignOrigin: [0.5, 0.8], autoRotate: true, start: 0.62, end: 1 }, ease: "none",
        scrollTrigger: { trigger: ".site__hero", start: "top top", end: "bottom top", scrub: 0.6 }, immediateRender: false });
      gsap.from(".site__pin", { y: -40, autoAlpha: 0, duration: 0.7, ease: "back.out(2.4)", stagger: 0.25, delay: 0.6 });
    }
    const cards = $$(".hcard");
    if (cards.length) {
      gsap.from(cards, { y: 70, rotate: (i) => (i % 2 ? 6 : -6), autoAlpha: 0, duration: 0.9, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: ".hub", start: "top 88%" } });
      // each card's little road draws itself as it scrolls in
      cards.forEach((c) => gsap.from(c.querySelector("path"), { drawSVG: "0%", duration: 1.1, ease: "power2.inOut", scrollTrigger: { trigger: c, start: "top 92%" } }));
    }
    if (tickets.length) {
      gsap.from(tickets, { y: 80, rotate: (i) => (i % 2 ? 10 : -10), autoAlpha: 0, duration: 1, ease: "expo.out", stagger: 0.09,
        scrollTrigger: { trigger: ".fares-t", start: "top 85%" } });
    }
  };
}
