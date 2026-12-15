import "./blog.css";
import { $$, lenis } from "../core";

/** legal pages: contents links glide to their section */
export default function doc() {
  $$<HTMLAnchorElement>("[data-toc]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    lenis.scrollTo("#" + a.dataset.toc, { offset: -110, duration: 1.1 });
  }));
}
