import { esc } from "../src/blog/shared.js";

export const planner = "/best-time-to-visit-uttarakhand";
export const reviewed = "2026-12-15";
const registration = "https://registrationandtouristcare.uk.gov.in/";
const months = [
  ["January", "Auli in winter", "/auli-skiing-guide", "Ask your stay in Joshimath or Auli where a cab can meet you if the last stretch is restricted. Price that transfer separately."],
  ["February", "Char Dham planning", "/char-dham-yatra-2027", "Compare two tentative departure weeks and the number of overnight stops. Wait for official dates before committing to non-refundable stays."],
  ["March", "Rishikesh airport transfers", "/blog/dehradun-airport-to-rishikesh-taxi-fare", "Send your flight number and the name of the ashram or hotel. Check which side of the river the vehicle can reach."],
  ["April", "Kedarnath from Haridwar", "/haridwar-to-kedarnath", "Confirm registration and opening dates first. Agree on the roadhead, the onward transfer and the day your cab will collect you."],
  ["May", "Family trips to Nainital", "/nainital", "Ask whether your hotel has vehicle access at check-in time. Include suitcases and any pushchair when choosing a vehicle."],
  ["June", "Mussoorie from Jolly Grant", "/jolly-grant-airport-to-mussoorie", "Compare a one-way airport transfer with keeping the cab for sightseeing. Check the hotel gate, parking and return pickup before choosing."],
  ["July", "Monsoon road reports", "/road-conditions", "Check when each route was last reported. Ask the driver to verify your particular stretch before you leave and agree on a backup stop."],
  ["August", "Flexible hill itineraries", "/uttarakhand-itineraries", "Leave a spare day before the return train. Ask what an extra night or a change of pickup town would cost."],
  ["September", "Badrinath via Joshimath", "/blog/rishikesh-to-badrinath-taxi-guide-2026", "Compare a through journey with an overnight stop. Check current access and the dates of your onward connections."],
  ["October", "Kedarnath and Badrinath", "/kedarnath-badrinath-do-dham", "Verify both shrines’ closing dates for your year before choosing the order of visits. Leave time for the return from the roadhead."],
  ["November", "Chopta transfers", "/taxi/rishikesh-to-chopta", "Share the name of your lodge as well as your trailhead. Agree on a return meeting point and a waiting charge."],
  ["December", "Winter hill holidays", "/uttarakhand-winter-travel-guide", "Check Christmas and New Year vehicle access with your hotel. Ask for a written holiday quote and an alternative drop point."]
];

// Each note answers a different trip question. Keep the existing route and guide URLs.
const notes = {
  "/auli-skiing-guide": ["January", "Taking ski bags to Auli?", "Send the number and length of your bags before choosing a vehicle. Ask whether your hotel provides the final transfer and where it collects guests.", "/taxi/dehradun-to-auli", "Compare Dehradun to Auli vehicles"],
  "/uttarakhand-snowfall-guide": ["January", "Planning around snow", "Choose a base you would enjoy even without snow. Check cancellation terms for both the cab and your stay before reserving a second night.", "/uttarakhand-winter-travel-guide", "Plan a winter itinerary"],
  "/uttarakhand-winter-travel-guide": ["December", "One hill station or two?", "For a short break, compare the transfer from your arrival point first. Pair Kathgodam station with Nainital or Jolly Grant airport with Mussoorie. Ask for separate prices for local outings.", "/distance-guide", "Compare road distances"],
  "/mussoorie": ["December", "A winter drop near Mall Road", "Ask reception for the nearest permitted pickup point at your arrival time. If the hotel arranges a porter or shuttle, send both drivers the same meeting pin.", "/blog/mussoorie-winter-line-and-taxi-restrictions", "Read the Mussoorie access guide"],
  "/nainital": ["May", "Summer arrivals at Naini Lake", "Ask whether to meet your hotel near Mallital or Tallital. Confirm luggage transfer if cars cannot reach the entrance and reserve the station return separately.", "/services/kathgodam-to-nainital-taxi", "Check the fare from Kathgodam"],
  "/services/kathgodam-to-nainital-taxi": ["June", "Kathgodam to Nainital distance in summer", "Allow about 34–35 km and usually 1½–2 hours from the station. Add time for peak traffic and any walk to your hotel. For the return, work backwards from your train departure.", "/blog/kathgodam-to-nainital-taxi-guide-2026", "Compare Nainital drop options"],
  "/taxi/haridwar-to-rishikesh": ["March", "Haridwar to Rishikesh distance by road", "The journey is about 25–30 km and usually takes 45–60 minutes in ordinary traffic. Check the exact ghat or ashram gate before setting a pickup time for a ceremony.", "/blog/haridwar-to-rishikesh-taxi-fare-ashram-drop-guide", "Plan an ashram drop"],
  "/rishikesh": ["March", "Arriving for a retreat?", "Send the retreat start time and the closest vehicle entrance. If friends arrive on different flights, compare airport waiting charges with separate pickups.", "/dehradun-airport-taxi", "Arrange a Jolly Grant pickup"],
  "/dehradun-airport-taxi": ["June", "Summer airport connections", "For a group arriving on several flights, list the last scheduled arrival and total bags. Ask when waiting charges start and whether the quote includes the airport pickup fee.", "/jolly-grant-airport-to-mussoorie", "Plan the Mussoorie transfer"],
  "/char-dham": ["February", "Planning the next Char Dham season", "Use earlier itineraries to compare travel days. Ask for a fresh quote based on this year’s party size, nights and confirmed dates before paying a deposit.", "/char-dham-yatra-2027", "Plan a 2027 pilgrimage"],
  "/char-dham-yatra-2027": ["February", "What can I arrange before dates are announced?", "Prepare two date ranges, overnight towns and a passenger count for a provisional quote. Check the official portal for registration and dates. A cab enquiry does not register a pilgrim.", registration, "Check Uttarakhand Tourism registration"],
  "/kedarnath": ["April", "Separate the road and onward journeys", "Confirm your permitted drop point, the onward arrangement and how long the driver will wait. Ask for the cost of collection on a different day if your return changes.", "/sonprayag-to-gaurikund", "Check the Sonprayag transfer"],
  "/badrinath": ["September", "Planning an autumn return", "Check the current opening window and route reports before booking. Compare returning to the same hotel with continuing to a different overnight stop.", "/road-conditions", "Review dated road notes"],
  "/road-conditions": ["July", "Is this report recent enough for my trip?", "Match the route and date to your journey. A past report cannot confirm today’s access. Check current local advisories and confirm with your driver before changing a hotel or train reservation.", "/route-planner", "Review the planned route"],
  "/toll-calculator": ["August", "Comparing costs when the route changes", "Calculate the outward and return journeys separately if you expect to use different roads. Check which tolls your written cab quote includes before adding them to the budget.", "/road-conditions", "Check the dates of route reports"],
  "/taxi/rishikesh-to-chopta": ["November", "Booking a late-season return", "Ask your lodge for the nearest accessible meeting point. Compare the cost of a driver staying overnight with a separate pickup after the trek.", "/blog/rishikesh-to-chopta-tungnath-trek-guide-2026", "Plan the trek transfer"]
};
export const seasonalPaths = new Set([planner, ...Object.keys(notes)]);
export function seasonalContent(path) {
  if (path === planner) return `<section class="prose__sec" id="travel-month" data-seasonal>
    <h2>Choose your travel month</h2>
    <p>Use these pickup ideas for your next trip. The 2026 event calendar below is historical for 2027 trips. Confirm prices, access and <a href="${registration}">pilgrimage dates</a> for your own journey.</p>
    <nav aria-label="Travel months" class="travel-months">${months.map(([m]) => `<a href="#trip-${m.toLowerCase()}">${m}</a>`).join("")}</nav>
    ${months.map(([m, label, url, tip]) => `<h3 id="trip-${m.toLowerCase()}">${m} · <a href="${url}">${esc(label)}</a></h3><p>${esc(tip)}</p>`).join("")}
    <p><a href="/book">Request a quote for your travel dates</a></p></section>`;
  if (!notes[path]) return "";
  const [month, heading, text, url, link] = notes[path];
  return `<aside data-seasonal><h2>${esc(heading)}</h2><p>${esc(text)}</p><p><a href="${url}">${esc(link)}</a> · <a href="${planner}#trip-${month.toLowerCase()}">${month} travel ideas</a></p></aside>`;
}
