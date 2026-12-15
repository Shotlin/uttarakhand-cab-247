import { lenis } from "./core";

type Page = { path: string; title: string; description: string; seasonal?: string };
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function initSearch() {
  const dialog = document.querySelector<HTMLDialogElement>("#site-search");
  if (!dialog) return;
  const input = dialog.querySelector("input")!;
  const results = dialog.querySelector("nav")!;
  let pages: Page[] = [];
  function show() {
    const terms = words(input.value).split(" ").filter(t => !["to","from","in"].includes(t));
    const matches = pages.map(page => {
      const name = words(page.title + " " + page.path);
      const full = name + " " + words(page.description + " " + (page.seasonal || ""));
      const score = terms.every(t => full.includes(t)) ? terms.filter(t => name.includes(t)).length : -1;
      return { page, score };
    }).filter(m => m.score >= 0).sort((a,b) => b.score - a.score);
    results.replaceChildren();
    for (const {page} of matches.slice(0, 25)) {
      const a = document.createElement("a");
      a.href = page.path;
      a.textContent = page.title;
      results.append(a);
    }
    if (!matches.length) results.textContent = "Try a town, route or service. You can also request a quote below.";
  }
  async function open() {
    dialog!.showModal();
    input.focus();
    lenis.stop();
    if (!pages.length) {
      results.textContent = "Loading routes…";
      try {
        const res = await fetch("/search-index.json");
        if (!res.ok) throw new Error();
        pages = await res.json();
      } catch {
        results.textContent = "Search is unavailable. Browse destinations or request a quote below.";
        return;
      }
    }
    show();
  }
  document.querySelector("[data-open-search]")?.addEventListener("click", open);
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !dialog.open) {
      e.preventDefault();
      open();
    }
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  input.addEventListener("input", show);
  dialog.addEventListener("click", e => {
    if (e.target === dialog || (e.target as Element).closest("a,button")) dialog.close();
  });
  dialog.addEventListener("close", () => { if (!document.documentElement.classList.contains("menu-open")) lenis.start(); });
}
