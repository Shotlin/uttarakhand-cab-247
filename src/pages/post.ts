import "./blog.css";
import { gsap, $, $$, reduced, ScrollTrigger, finePointer, lenis } from "../core";

/** one article: a cab drives the reading road, each chapter plants its flag, the cover breathes */
export default function post() {
  const bar = $(".readbar"), cab = $(".readbar__cab"), fill = $(".readbar__fill");
  const article = $(".prose");
  const reader = article.querySelector<HTMLButtonElement>("[data-reader]");
  if (reader) {
    const refresh = () => { lenis.resize(); ScrollTrigger.refresh(); };
    reader.addEventListener("click", () => {
      const active = document.body.classList.toggle("focus-reading");
      reader.setAttribute("aria-pressed", String(active));
      reader.textContent = active ? "Exit focus" : "Focus reading";
      refresh();
      lenis.scrollTo(reader, { offset: -110, immediate: true });
    });
    let size = parseFloat(getComputedStyle(article).fontSize);
    $$<HTMLButtonElement>("[data-size]", article).forEach(button => {
      button.addEventListener("click", () => {
        size = Math.max(16, Math.min(26, size + Number(button.dataset.size)));
        article.style.fontSize = size + "px";
        refresh();
      });
    });
  }
  const secs = $$("[data-mile]", article);
  const flags = $$("[data-flag]", bar);
  const links = $$<HTMLAnchorElement>("[data-toc]");

  // reading progress: the cab's position along the road is how far through the article you are
  ScrollTrigger.create({
    trigger: article, start: "top 70%", end: "bottom 60%",
    onUpdate: (s) => {
      const p = s.progress * 100;
      cab.style.left = p + "%";
      fill.style.width = p + "%";
      cab.classList.toggle("is-moving", Math.abs(s.getVelocity()) > 40);
    },
    onToggle: (s) => bar.classList.toggle("is-on", s.isActive || s.progress > 0),
  });

  // chapters: flag on the road, active entry in the contents, heading number stamps in
  secs.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec, start: "top 55%", end: "bottom 55%",
      onToggle: (s) => {
        if (s.isActive) {
          links.forEach((a) => a.classList.toggle("is-on", a.dataset.toc === sec.id));
          flags.forEach((f, j) => f.classList.toggle("is-past", j <= i));
        }
      },
    });
    if (reduced) return;
    const n = $(".prose__n", sec);
    gsap.from(n, { scale: 2.4, rotate: -25, autoAlpha: 0, duration: 0.7, ease: "back.out(2)", scrollTrigger: { trigger: sec, start: "top 80%" } });
    gsap.from($$(":scope > :not(h2, .section-anchor)", sec).slice(0, 4), { y: 18, opacity: 0.8, duration: 0.65, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: sec, start: "top 82%" } });
  });

  // contents links glide with the smooth scroller instead of jumping
  links.forEach((a) => a.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    lenis.scrollTo("#" + a.dataset.toc, { offset: -110, duration: 1.1 });
    history.replaceState(null, "", "#" + a.dataset.toc);
  }));
  flags.forEach((f) => f.addEventListener("click", () => lenis.scrollTo("#" + f.dataset.flag, { offset: -110, duration: 1.1 })));

  // share: the native sheet on phones, WhatsApp otherwise; copy puts the clean URL on the clipboard
  const share = $<HTMLAnchorElement>("[data-share]");
  if (share) {
  share.href = `https://wa.me/?text=${encodeURIComponent(document.title.split(" | ")[0] + " " + location.origin + location.pathname)}`;
  share.addEventListener("click", (e) => {
    if (!navigator.share || finePointer) return;
    e.preventDefault();
    navigator.share({ title: document.title, url: location.origin + location.pathname }).catch(() => {});
  });
  const copy = $<HTMLButtonElement>("[data-copy]");
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(location.origin + location.pathname); copy.textContent = "Link copied ✓"; } catch { copy.textContent = "Copy failed"; }
    setTimeout(() => (copy.textContent = "Copy link"), 2200);
  });
  }

  // tables scroll sideways inside their own frame on phones
  $$("table", article).forEach((t) => { const w = document.createElement("div"); w.className = "prose__table"; t.replaceWith(w); w.append(t); });

  // the cover photo tilts toward the pointer and drifts slower than the page
  const cover = $("[data-cover]");
  if (!cover) return;
  if (!reduced) {
    gsap.to($("img", cover), { yPercent: 8, ease: "none", scrollTrigger: { trigger: cover, start: "top top", end: "bottom top", scrub: true } });
    if (finePointer) {
      const rx = gsap.quickTo(cover, "rotationY", { duration: 0.8, ease: "power3" }), ry = gsap.quickTo(cover, "rotationX", { duration: 0.8, ease: "power3" });
      cover.addEventListener("pointermove", (e) => { const r = cover.getBoundingClientRect(); rx(((e.clientX - r.left) / r.width - 0.5) * 10); ry(-((e.clientY - r.top) / r.height - 0.5) * 8); });
      cover.addEventListener("pointerleave", () => { rx(0); ry(0); });
    }
  }
  return () => {
    if (reduced) return;
    gsap.fromTo(cover, { rotate: 9, y: 120, autoAlpha: 0 }, { rotate: 2.5, y: 0, autoAlpha: 1, duration: 1.4, ease: "expo.out", delay: 0.2 });
  };
}
