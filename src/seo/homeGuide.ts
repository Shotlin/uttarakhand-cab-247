import { matchFare } from "../tools/published";

type Section = { heading: string; html: string; kicker: string };
const routes = [
  ["Jolly Grant Airport", "Rishikesh"], ["Jolly Grant Airport", "Mussoorie"],
  ["Haridwar", "Rishikesh"], ["Kathgodam", "Nainital"],
  ["Haridwar", "Sonprayag (Kedarnath road approach)"], ["Haridwar", "Badrinath"],
  ["Rishikesh", "Chopta"], ["Rishikesh", "Govindghat"]
];
function fareRow([from, to]: string[]) {
  const fare = matchFare(from, to);
  if (!fare?.sedan) throw Error("Missing homepage fare for " + to);
  const url = new URLSearchParams({ from, to }).toString().replaceAll("&", "&amp;");
  return `<a class="guide-route" href="/taxi-rates?${url}">
    <span><strong>${from} → ${to}</strong><small>${fare.distance} km · ${fare.duration.replace(/(\d)-(\d)/g, "$1–$2")}</small></span>
    <span><strong>₹${fare.sedan.toLocaleString("en-IN")}</strong><small>View fare ↗</small></span></a>`;
}

const vehicles = [
  ["sedan-section","sedan"], ["ertiga","ertiga"], ["traveller","tempo-traveller"]
];
function fleet(html: string) {
  const groups = Array.from(html.matchAll(/<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>\s*<p>(.*?)<\/p>\s*<p>Best for: (.*?)<\/p>/g));
  return groups.map(([, title, models, seats, use], i) => {
    const [image, slug] = vehicles[i];
    return `<article class="guide-car"><img loading="lazy" src="/gallery/${image}/hero.webp" alt="" />
      <div><span class="guide-tag">${seats.replace(" – ", "–")}</span><h3>${title}</h3>
      <strong>${models}</strong><p>${use}</p><a href="/fleet/${slug}">View ${models.split(" · ")[0].replace("Maharaja","Tempo Traveller")} ↗</a></div></article>`;
  }).join("") + '<a href="/fleet">Compare all vehicles →</a>';
}

function reviews(html: string) {
  // In the archive the traveller and date follow the quotation and trip.
  const entries = Array.from(html.matchAll(/<p>(“[^<]+”)<\/p>\s*<p>([^<]+)<\/p>\s*<p>([^<]+)<\/p>\s*<p>(Google Review · [^<]+)<\/p>/g),
    ([, quote, trip, author, date]) => `<figure class="guide-review">
      <figcaption><span aria-hidden="true">${author.split(" ").slice(0,2).map(word => word[0]).join("")}</span>
      <div><strong>${author}</strong><small>${date}</small></div><b class="guide-tag">${trip}</b></figcaption>
      <blockquote>${quote}</blockquote></figure>`);
  const rating = html.match(/<p>([\d.]+ out of 5)(Based on [^<]+)<\/p>/);
  return `${rating ? `<div class="guide-rating"><strong>★ ${rating[1]}</strong> ${rating[2]}</div>` : ""}
    ${entries.slice(0,2).join("")}
    <details class="guide-more"><summary>More guest reviews (${entries.length-2})</summary>${entries.slice(2).join("")}</details>`;
}

export function homeGuide({ heading, html, kicker }: Section) {
  let id = "";
  switch (heading) {
    case "Private Taxi Services Across Uttarakhand":
      html = html.replace("Popular destinations", "</p><p>Popular destinations").replace("Approved fixed", "</p><p>Approved fixed");
      break;
    case "What taxi services does Uttarakhand Cab 24/7 provide?":
      html = html.replace(/<p>(Founded|Phone|Assistance|Local ground support|Char Dham Package|Fare policy)([^<]+)<\/p>/g,
        '<div class="spec"><dt>$1</dt><dd>$2</dd></div>')
        .replace(/(?:<div class="spec">.*?<\/div>\s*)+/g, '<dl class="specs">$&</dl>')
        .replace("+91 92589 12169</dd>", '<a href="tel:+919258912169">+91 92589 12169</a></dd>');
      html = `<details class="guide-more"><summary>Service areas, support and fare policy</summary>${html}</details>`;
      break;
    case "What to Expect When You Book":
      html = html.replace(/(<h3>.*?<\/h3>)\s*(<p>.*?<\/p>)/g, '<div class="guide-item">$1$2</div>');
      break;
    case "Popular Routes & Fares":
      id = "popular-fares";
      kicker = "One-way sedan fares";
      html = `<p>Fares include fuel, tolls and driver charges. Parking is extra. Select a route to compare vehicles.</p>
        <div class="guide-routes">${routes.map(fareRow).join("")}</div><a href="/taxi-rates">See all taxi rates →</a>`;
      break;
    case "Our Premium Fleet":
      id = "vehicle-guide";
      kicker = "Choose by group size";
      html = fleet(html);
      break;
    case "We let our guests do the talking.":
      id = "guest-reviews";
      html = reviews(html);
      break;
    case "Char Dham Planning Help":
      html = html.replace("<p>Included With Your Booking</p>", '<strong>Included with your booking</strong>')
        .replace(/<p>([^<]+)<\/p>\s*(<p>[^<]+<\/p>)/g, '<div class="guide-item"><h3>$1</h3>$2</div>');
      break;
  }
  return `<section class="seo__part home-guide"${id ? ` id="${id}"` : ""}>${kicker ? `<p class="kicker">${kicker}</p>` : ""}<h2 class="seo__h">${heading}</h2>${html}</section>`;
}
