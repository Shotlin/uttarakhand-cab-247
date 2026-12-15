// Keep the live quick answers. Add practical comparisons before the long guide.
const tips = {
  "rishikesh-to-chopta-tungnath-trek-guide-2026": [
    "Rishikesh", "Chopta", "Where should the cab meet you after the trek?",
    "Share the name of your stay and the trailhead with your driver. If you need a return pickup, agree on a meeting point, a time window and the cost of waiting. Compare that written quote with a one-way drop before you book."
  ],
  "haridwar-to-rishikesh-taxi-fare-ashram-drop-guide": [
    "Haridwar", "Rishikesh", "Haridwar Junction to an ashram or Tapovan",
    "Travelling alone with a small bag? Compare a bus or shared ride with the cost of getting from its stop to your ashram. For a private cab, send the station exit, the ashram gate and a map pin. Ask where the vehicle can stop and how far you’ll need to walk with luggage."
  ],
  "kathgodam-to-nainital-taxi-guide-2026": [
    "Kathgodam", "Nainital", "From Kathgodam railway station to your hotel",
    "A shared seat and a private taxi cover different parts of the journey. Ask where a shared ride ends, then include the last transfer to your hotel in the comparison. For a station pickup, send your train number and hotel pin. Confirm access to the entrance and ask how waiting time is handled if your train runs late."
  ],
  "rishikesh-to-badrinath-taxi-guide-2026": [
    "Rishikesh", "Badrinath", "One long drive or a halt near Joshimath?",
    "Compare the full travel day, including breaks, with the check-in time at your stay. If your plans depend on an early arrival, ask for a separate quote with an overnight halt. Confirm the second day’s vehicle cost and accommodation before comparing it with a one-way drop."
  ],
};
export function guideTip(slug) {
  const item = tips[slug];
  if (!item) return "";
  const [from, to, title, text] = item;
  return `<aside><h3>${title}</h3><p>${text}</p><p><a href="/taxi-rates?from=${from}&amp;to=${to}">Check the ${from} to ${to} taxi fare by vehicle</a>${to === "Badrinath" ? ' · <a href="/road-conditions">Check the dates of road reports</a>' : ""}</p></aside>`;
}
