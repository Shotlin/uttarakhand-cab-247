/**
 * Build-time SEO content. vite.config.ts renders these into each page's HTML, so search engines and
 * AI crawlers read the fares, fleet, packages and answers without running any JavaScript.
 * Every fact here comes from the site's own data (src/data.ts, src/routes.gen.ts) or the client's
 * published policies. Edit the data, not this file, when prices change.
 */
import { ROUTES, FLEET, PACKAGES, DHAMS, PLACES } from "../data";

export const BIZ = {
  name: "Uttarakhand Cab 24/7",
  phone: "+91 92589 12169",
  tel: "+919258912169",
  email: "official.uttarakhandcab@gmail.com",
  wa: "https://wa.me/919258912169",
  ig: "https://www.instagram.com/uttarakhand.cab/",
  fb: "https://www.facebook.com/Uttarakhandcab247",
  maps: "https://www.google.com/maps?cid=13837625620325260460",
};

type QA = [string, string];
export type SeoPage = { heading: string; lead: string; body?: string; faq: QA[]; schema?: (site: string) => object[] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const strip = (s: string) => s.replace(/<[^>]+>/g, "");

const INCLUDED = "fuel, highway tolls, applicable state taxes and the driver's charges and allowance";
const routeName = (r: (typeof ROUTES)[number]) => `${r[0]} to ${r[1]}`;
const find = (a: string, b: string) => ROUTES.find((r) => r[0] === a && r[1] === b)!;
const airport = find("Jolly Grant Airport", "Dehradun");

const AREAS = ["Dehradun", "Jolly Grant Airport", "Mussoorie", "Rishikesh", "Haridwar", "Dhanaulti", "Chakrata", "Nainital", "Bhimtal", "Kainchi Dham", "Jim Corbett", "Auli", "Joshimath", "Chopta", "Kedarnath", "Badrinath", "Gangotri", "Yamunotri", "Delhi NCR", "Chandigarh"];

/* ---------------- shared answers ---------------- */
const FAQ = {
  included: ["What is included in the taxi fare?", `Published fixed fares include ${INCLUDED}. Parking is the only standard extra and is paid at actuals where it applies. There is no surge pricing and the fare is confirmed in writing before you pay anything.`] as QA,
  book: ["How do I book a taxi with Uttarakhand Cab 24/7?", `Send your pickup, drop, date, number of passengers and luggage on WhatsApp or call <a href="tel:${BIZ.tel}">${BIZ.phone}</a>. We check the route and vehicle, share the fare in writing, then take a booking advance. Driver and vehicle details are shared before pickup. You can also use the <a href="/book/">booking planner</a>.`] as QA,
  hours: ["Can I book a taxi late at night or early in the morning?", "Yes. We operate 24/7, including early-morning and late-night Jolly Grant Airport pickups and drops. On mountain routes, driving times are planned around daylight for safety."] as QA,
  areas: ["Do you only operate in Dehradun?", "No. We are based in Dehradun but drive across Uttarakhand, Garhwal and Kumaon: Mussoorie, Rishikesh, Haridwar, Nainital, Jim Corbett, Auli, Chopta and all four Char Dham shrines, plus trips from and to Delhi NCR and Chandigarh."] as QA,
  airport: ["Do you provide Jolly Grant Airport taxi pickup?", `Yes. Jolly Grant Airport (Dehradun) to Dehradun city is ${airport[2]} km, about ${airport[3]}, at a fixed ${inr(airport[4])} in a sedan. Share your flight number and we plan the pickup around your arrival time.`] as QA,
  chardham: ["Can I book a taxi for the Char Dham Yatra?", `Yes. The full Char Dham Yatra (Yamunotri, Gangotri, Kedarnath, Badrinath) takes about 10 days by road, from ${inr(PACKAGES[0].sedan)} in a sedan or ${inr(PACKAGES[0].suv)} in an SUV as a regular/high-season reference. Peak May–June dates are confirmed live. See the <a href="/tours/">Char Dham and tour packages</a>.`] as QA,
  advance: ["Do I need to pay an advance?", "Yes. A booking advance confirms the vehicle once you have agreed the written fare. The balance is settled as agreed for your trip."] as QA,
  cancel: ["What happens if I cancel my booking?", "For customer-initiated cancellations the advance is non-refundable, but a Credit Note may be considered case by case (for example early cancellations, medical emergencies or government restrictions). A Credit Note is valid for 2 months for an eligible future booking. If we cannot provide the confirmed service and no acceptable replacement is available, the advance is refunded or adjusted."] as QA,
  reschedule: ["Can I reschedule my trip?", "Yes, subject to vehicle, driver and route availability. Contact us as early as possible on WhatsApp or by phone; fare revisions may apply for new dates."] as QA,
  vehicle: ["Which vehicle should I book?", "A Sedan suits up to 4 passengers and airport runs, an Ertiga fits families of up to 6 with luggage, the Innova Crysta is our pick for Char Dham and long mountain days, and the Tempo Traveller or Force Urbania carries groups of 8–12."] as QA,
};

/* ---------------- tables ---------------- */
/** numCols: trailing numeric columns (right-aligned); wrap: column indexes allowed to wrap (others stay on one line) */
const table = (cap: string, head: string[], rows: string[][], numCols = 0, wrap: number[] = []) => `
  <div class="seo__table" role="region" aria-label="${esc(cap)}" tabindex="0">
    <table>
      <caption>${esc(cap)}</caption>
      <thead><tr>${head.map((h, i) => `<th scope="col"${i >= head.length - numCols ? ' class="n"' : ""}>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td${i >= r.length - numCols ? ' class="n"' : wrap.includes(i) ? ' class="w"' : ""}>${c}</td>`)).join("")}</tr>`).join("")}</tbody>
    </table>
  </div>`;

const fareRows = ROUTES.map((r) => [esc(routeName(r)), `${r[2]} km`, esc(r[3]), inr(r[4]), inr(r[5]), inr(r[6])]);

const popular = [find("Jolly Grant Airport", "Dehradun"), find("Dehradun", "Mussoorie"), find("Dehradun", "Rishikesh"), find("Dehradun", "Haridwar"), find("Jolly Grant Airport", "Rishikesh"), find("Dehradun", "Nainital")];

/* ---------------- pages ---------------- */
export const PAGES: Record<string, SeoPage> = {
  "/": {
    heading: "Taxi service in Dehradun and across Uttarakhand",
    lead: `Uttarakhand Cab 24/7 has been a Dehradun taxi service since 2011: Jolly Grant Airport transfers, one-way cabs, local sightseeing, Char Dham yatra and multi-day hill tours with your own driver. Every fare is fixed and agreed before you travel, and includes ${INCLUDED}.`,
    body: `
      <h3 class="seo__sub">Popular fixed fares</h3>
      <ul class="seo__chips">${popular.map((r) => `<li><a href="/fares/"><span>${esc(routeName(r))}</span><b>${inr(r[4])}</b><small>sedan · ${r[2]} km</small></a></li>`).join("")}</ul>
      <p class="seo__note">All ${ROUTES.length} published routes are on the <a href="/fares/">taxi fares page</a>. Vehicles: ${FLEET.map((v) => esc(v.name)).join(", ")} (<a href="/fleet/">see the fleet</a>).</p>
      <h3 class="seo__sub">Where we drive</h3>
      <p class="seo__areas">${AREAS.map(esc).join(" · ")}</p>`,
    faq: [
      ["What taxi services does Uttarakhand Cab 24/7 provide?", "Private taxis across Uttarakhand: Jolly Grant Airport transfers, one-way and outstation cabs, local sightseeing in Dehradun, Mussoorie, Rishikesh and Haridwar, Char Dham, Do Dham and Ek Dham yatra, Kedarnath helicopter assistance, multi-day tours, weddings and corporate travel."],
      ["Are your taxi fares fixed or metered?", `Fixed. Published route fares include ${INCLUDED}; parking is extra at actuals. The fare is confirmed in writing at booking and there is no surge pricing.`],
      FAQ.book, FAQ.airport, FAQ.chardham, FAQ.hours,
    ],
  },
  "/fares/": {
    heading: `Uttarakhand taxi fares 2026: all ${ROUTES.length} fixed routes`,
    lead: `One-way fixed fares from Dehradun, Jolly Grant Airport, Haridwar, Rishikesh, Delhi and Kathgodam. Each fare includes ${INCLUDED}; parking is extra at actuals. SUV prices apply to the Ertiga; Char Dham peak dates are quoted live.`,
    body: table(`Uttarakhand one-way taxi fares, ${new Date().getFullYear()}`, ["Route", "Distance", "Time", "Sedan", "Ertiga / SUV", "Innova Crysta"], fareRows, 3),
    faq: [
      FAQ.included,
      ["Are parking charges included?", "No. Parking is the only standard exclusion and is paid at actuals where it applies. Fuel, tolls, state taxes and driver allowance are already in the fare."],
      ["Is there surge pricing?", "No. The published fare is the fare you pay for that route and vehicle. It is confirmed in writing before you pay the booking advance."],
      ["How much is a taxi from Jolly Grant Airport to Dehradun?", `A fixed ${inr(airport[4])} in a sedan, ${inr(airport[5])} in an Ertiga or ${inr(airport[6])} in an Innova Crysta for the ${airport[2]} km drive (about ${airport[3]}).`],
      ["How much is a taxi from Dehradun to Mussoorie?", (() => { const r = find("Dehradun", "Mussoorie"); return `${inr(r[4])} in a sedan, ${inr(r[5])} in an Ertiga or ${inr(r[6])} in an Innova Crysta, one way. The ${r[2]} km climb takes about ${r[3]}.`; })()],
      ["What if my route is not listed?", `Send your pickup and drop on WhatsApp (<a href="${BIZ.wa}">${BIZ.phone}</a>) and we reply with a fixed written quote for your route and vehicle.`],
    ],
    schema: (site) => [{
      "@type": "OfferCatalog", "@id": site + "/fares/#catalog", name: "Uttarakhand one-way taxi fares",
      itemListElement: ROUTES.map((r) => ({ "@type": "Offer", price: r[4], priceCurrency: "INR", itemOffered: { "@type": "TaxiService", name: `${routeName(r)} taxi (Sedan)`, provider: { "@id": site + "/#business" } }, description: `${r[2]} km, about ${r[3]}. Includes fuel, tolls, taxes and driver allowance; parking extra.` })),
    }],
  },
  "/fleet/": {
    heading: "Our taxi fleet at a glance",
    lead: "Five vehicle types for every group size, all commercial, insured and driven by local hill drivers.",
    body: table("Uttarakhand Cab 24/7 fleet", ["Vehicle", "Model", "Seats", "Bags", "Best for", "Example fare"], FLEET.map((v) => [esc(v.name), esc(v.model), esc(v.pax), String(v.bags), esc(v.best), v.sample[1] ? `${esc(v.sample[0])}: ${inr(v.sample[1])}` : "Quoted on WhatsApp"]), 0, [2, 4]),
    faq: [
      FAQ.vehicle,
      ["Which vehicle is best for the Char Dham Yatra?", "The Toyota Innova Crysta: captain seats, strong climbing power and space for 6–7 passengers make long mountain days comfortable, especially for seniors. Groups can take a Tempo Traveller."],
      ["Do you have vehicles for groups?", "Yes. The Force Tempo Traveller seats 8–12 passengers for group yatras and office trips, and the Force Urbania offers premium group seating for weddings and corporate travel."],
      ["Do all vehicles have fixed fares?", `Yes for published routes: sedan, Ertiga and Innova Crysta fares are on the <a href="/fares/">fares page</a>. Group vehicles are quoted on WhatsApp for your dates and route.`],
    ],
  },
  "/tours/": {
    heading: "Char Dham yatra taxi and Uttarakhand tour packages",
    lead: `Ready-made trips by private cab with one driver for the whole journey. Package prices include ${INCLUDED}; parking, entry tickets, safaris and ropeways are extra.`,
    body: table("Uttarakhand taxi tour packages", ["Package", "Covers", "Days", "Sedan", "SUV / Ertiga"], PACKAGES.map((p) => [esc(p.name), esc(p.sub), String(p.days), p.sedan ? inr(p.sedan) : "Quoted live", p.suv ? inr(p.suv) : "Quoted live"]), 2, [1])
      + table("The four Char Dham shrines", ["Dham", "Altitude", "Deity", "Last stretch"], DHAMS.map((d) => [esc(d.name), `${d.alt.toLocaleString("en-IN")} m`, esc(d.deity), esc(d.access)]), 0, [3]),
    faq: [
      ["How many days does the Char Dham Yatra take by taxi?", "About 10 days for all four shrines (Yamunotri, Gangotri, Kedarnath, Badrinath) from Dehradun or Haridwar. Do Dham (Kedarnath and Badrinath) takes about 5 days and Ek Dham 2–3 days."],
      FAQ.chardham,
      ["Is registration required for the Char Dham Yatra?", "Yes. The Uttarakhand government requires every pilgrim to register for the Char Dham Yatra before travelling. We can guide you through it when you book."],
      ["Which vehicle is best for Char Dham?", "The Innova Crysta for comfort on long mountain days; a Tempo Traveller for groups of 8–12."],
      ["Do you help with Kedarnath helicopter tickets?", "We assist with Kedarnath helicopter booking and arrange transfers to the Phata, Sersi or Guptkashi helipads."],
      ["Can I customise the itinerary or add days?", "Yes. Share your dates and stops on WhatsApp and we send a revised written quote for the whole trip."],
    ],
    schema: (site) => [{
      "@type": "ItemList", "@id": site + "/tours/#packages", name: "Uttarakhand tour packages by taxi",
      itemListElement: PACKAGES.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristTrip", name: p.name, description: `${p.sub}. ${p.days} days by private cab from Dehradun.`, provider: { "@id": site + "/#business" }, ...(p.sedan ? { offers: { "@type": "Offer", price: p.sedan, priceCurrency: "INR", description: "Sedan, from" } } : {}) } })),
    }],
  },
  "/book/": {
    heading: "Booking a taxi with us",
    lead: `Plan the trip in four steps and send it on WhatsApp, or call ${BIZ.phone}. You get a written fixed fare before anything is booked.`,
    faq: [FAQ.book, FAQ.advance, FAQ.hours, FAQ.cancel, FAQ.reschedule, FAQ.included],
  },
  "/about/": {
    heading: "About Uttarakhand Cab 24/7",
    lead: "A Dehradun taxi company since 2011: one cab and a phone that never sleeps, grown into a full fleet with 10,000+ rides and a 4.9★ Google rating. Local drivers who know the hill roads, fixed fares and 24/7 support.",
    body: `<h3 class="seo__sub">Where we drive</h3><p class="seo__areas">${AREAS.map(esc).join(" · ")}</p>`,
    faq: [
      FAQ.areas,
      ["Why book a local operator instead of an app cab for hill trips?", "For outstation and multi-day trips you can agree the route, return pickup, driving days and fare in writing before you travel, with a driver who knows mountain roads and a team you can reach 24/7."],
      ["Who are your drivers?", "Local, experienced hill drivers who regularly drive the Char Dham and Kumaon routes, focused on safe mountain driving."],
      FAQ.hours,
    ],
  },
  "/stories/": {
    heading: "What guests say about our taxi service",
    lead: `Rated 4.9★ on Google by travellers across Uttarakhand. Read every review on our <a href="${BIZ.maps}" target="_blank" rel="noopener">Google profile</a> or follow trips on <a href="${BIZ.ig}" target="_blank" rel="noopener">Instagram</a>.`,
    faq: [
      ["Is Uttarakhand Cab 24/7 safe for families and seniors?", "Yes. Guests regularly mention punctual pickups, clean vehicles and careful mountain driving. For seniors we recommend the Innova Crysta and daylight driving on hill stretches."],
      FAQ.areas, FAQ.book,
    ],
  },
};

/* ---------------- render ---------------- */
export function renderSeo(route: string): string {
  const p = PAGES[route];
  if (!p) return "";
  const faq = p.faq.map(([q, a], i) => `
      <details class="faq"${i === 0 ? " open" : ""}>
        <summary><h3>${esc(q)}</h3><span aria-hidden="true"></span></summary>
        <p>${a}</p>
      </details>`).join("");
  return `
  <section class="seo" aria-labelledby="seo-h">
    <div class="wrap seo__wrap">
      <div class="seo__main">
        <p class="kicker">Good to know</p>
        <h2 class="seo__h" id="seo-h">${esc(p.heading)}</h2>
        <p class="seo__lead">${p.lead}</p>
        ${p.body ?? ""}
      </div>
      <div class="seo__faq">
        <h3 class="seo__sub">Questions guests ask</h3>
        ${faq}
      </div>
    </div>
  </section>`;
}

const CRUMB: Record<string, string> = { "/fares/": "Taxi fares", "/fleet/": "Fleet", "/tours/": "Char Dham & tours", "/book/": "Book a cab", "/about/": "About", "/stories/": "Reviews & stories" };

export function schemaFor(route: string, site: string, title: string, desc: string): string {
  const p = PAGES[route];
  const graph: object[] = [
    {
      "@type": "LocalBusiness", "@id": site + "/#business", name: BIZ.name, url: site + "/",
      description: "Dehradun-based private taxi service since 2011: airport transfers, one-way cabs, Char Dham yatra and Uttarakhand tours with fixed fares.",
      telephone: BIZ.phone, email: BIZ.email, foundingDate: "2011", priceRange: "₹₹",
      image: site + "/img/gen/paper-himalaya-og.jpg", logo: site + "/img/brand/taxi-logo.webp",
      address: { "@type": "PostalAddress", addressLocality: "Dehradun", addressRegion: "Uttarakhand", addressCountry: "IN" },
      geo: { "@type": "GeoCoordinates", latitude: 30.3165, longitude: 78.0322 },
      openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" },
      areaServed: AREAS.map((a) => ({ "@type": "Place", name: a })),
      hasMap: BIZ.maps, sameAs: [BIZ.ig, BIZ.fb, BIZ.maps],
      contactPoint: { "@type": "ContactPoint", telephone: BIZ.phone, contactType: "reservations", availableLanguage: ["English", "Hindi"], areaServed: "IN" },
    },
    { "@type": "WebSite", "@id": site + "/#website", url: site + "/", name: BIZ.name, publisher: { "@id": site + "/#business" }, inLanguage: "en-IN" },
    {
      "@type": "WebPage", "@id": site + route + "#webpage", url: site + route, name: title, description: desc,
      isPartOf: { "@id": site + "/#website" }, about: { "@id": site + "/#business" }, inLanguage: "en-IN",
      ...(route !== "/" ? { breadcrumb: { "@id": site + route + "#breadcrumb" } } : {}),
    },
  ];
  if (route !== "/" && CRUMB[route]) graph.push({
    "@type": "BreadcrumbList", "@id": site + route + "#breadcrumb",
    itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: site + "/" }, { "@type": "ListItem", position: 2, name: CRUMB[route], item: site + route }],
  });
  if (p) {
    graph.push({ "@type": "FAQPage", "@id": site + route + "#faq", mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: strip(a) } })) });
    if (p.schema) graph.push(...p.schema(site));
  }
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;
}

/** /llms.txt: a plain summary for AI assistants and answer engines */
export function llmsTxt(site: string): string {
  return `# ${BIZ.name}

> Dehradun-based private taxi service since 2011. Jolly Grant Airport transfers, one-way and outstation cabs, local sightseeing, Char Dham / Do Dham / Ek Dham yatra, Kedarnath helicopter assistance and multi-day Uttarakhand tours. Fixed fares including ${INCLUDED}; parking extra. Open 24/7. 4.9★ on Google, 10,000+ rides.

Contact: ${BIZ.phone} (call or WhatsApp ${BIZ.wa}) · ${BIZ.email}

## Pages
- [Home](${site}/): services overview and popular fares
- [Taxi fares](${site}/fares/): all ${ROUTES.length} published fixed one-way fares
- [Fleet](${site}/fleet/): ${FLEET.map((v) => v.name).join(", ")}
- [Char Dham & tours](${site}/tours/): yatra and tour packages with prices
- [Book a cab](${site}/book/): plan a trip and send it on WhatsApp
- [About](${site}/about/): company history and service area
- [Reviews & stories](${site}/stories/): guest photos and Google reviews

## Fixed one-way fares (INR: sedan / Ertiga / Innova Crysta)
${ROUTES.map((r) => `- ${routeName(r)} (${r[2]} km, ${r[3]}): ${r[4]} / ${r[5]} / ${r[6]}`).join("\n")}

## Tour packages (INR, sedan / SUV)
${PACKAGES.map((p) => `- ${p.name}: ${p.sub}, ${p.days} days, ${p.sedan ? `${p.sedan} / ${p.suv}` : "quoted live"}`).join("\n")}

## Destinations
${PLACES.map((p) => `- ${p.name}: ${p.tag}, from ${p.from[0]} ${p.from[1]} (sedan)`).join("\n")}
`;
}
