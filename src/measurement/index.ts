import { inject } from "@vercel/analytics";
import { getOrCreateSession, recordPhoneClick, recordWhatsappClick, trackFunnelEvent } from "./sessionAttribution";

export function initMeasurement() {
  // Custom preview aliases can use Vercel's production deployment.
  if (location.hostname !== "uttarakhand.cab" || /^\/pay(?:\/|$)/.test(location.pathname)) return;
  const id = "G-LCV4JP5NLJ";
  const w = window as Window & { dataLayer?: IArguments[] };
  w.dataLayer ??= [];
  if (window.gtag) return;
  window.gtag = function () { w.dataLayer!.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", id, { send_page_view: true });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.append(script);
  inject();
  getOrCreateSession();
  document.addEventListener("click", (event) => {
    const a = event.target instanceof Element && event.target.closest("a");
    if (!a || a.matches("[data-share]")) return;
    const label = a.textContent?.trim().slice(0, 80) || "link";
    if (a.protocol === "tel:") recordPhoneClick(label);
    else if (["wa.me", "api.whatsapp.com"].includes(a.hostname)) recordWhatsappClick(label);
    else if (a.pathname.replace(/\/$/, "") === "/book") trackFunnelEvent("quote_click", { cta_text: label });
  }, true);
  document.addEventListener("booking:whatsapp", () => recordWhatsappClick("booking-form"));
}
