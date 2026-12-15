export { ROUTES } from "./routes.gen.ts";

export const PHONE = "+91 92589 12169";
export const WA_NUMBER = "919258912169";
export const wa = (text: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export type Vehicle = {
  id: string; name: string; model: string; seats: number; pax: string; bags: number;
  img: string; road: string; inside: string; sticker: string;
  best: string; tag: string; sample: [string, number];
};

export const FLEET: Vehicle[] = [
  { id: "sedan", name: "Sedan", model: "Swift Dzire or similar", seats: 4, pax: "Up to 4 passengers", bags: 2,
    img: "/img/fleet/sedan.webp", road: "/img/fleet/sedan-road.webp", inside: "/img/fleet/sedan-road.webp", sticker: "/img/gen/st-sedan.webp",
    best: "Couples, small families, airport runs", tag: "Smart budget choice", sample: ["Airport → Dehradun", 1200] },
  { id: "ertiga", name: "Ertiga", model: "Maruti Suzuki Ertiga", seats: 6, pax: "Up to 6 passengers", bags: 3,
    img: "/img/fleet/ertiga.webp", road: "/img/fleet/ertiga-road.webp", inside: "/img/fleet/ertiga-int.webp", sticker: "/img/gen/st-innova.webp",
    best: "Families with luggage, hill tours", tag: "Built for families", sample: ["Airport → Rishikesh", 2500] },
  { id: "crysta", name: "Innova Crysta", model: "Toyota Innova Crysta 7S / 8S", seats: 7, pax: "6–7 passengers + driver", bags: 4,
    img: "/img/fleet/crysta.webp", road: "/img/fleet/crysta-night.webp", inside: "/img/fleet/crysta-int.webp", sticker: "/img/gen/st-innova.webp",
    best: "Char Dham, long mountain days, seniors", tag: "Premium comfort", sample: ["Airport → Rishikesh", 3000] },
  { id: "tempo", name: "Tempo Traveller", model: "Force Tempo Traveller", seats: 12, pax: "8–12 passengers", bags: 10,
    img: "/img/fleet/tempo.webp", road: "/img/fleet/tempo-int.webp", inside: "/img/fleet/tempo-int.webp", sticker: "/img/gen/st-tempo.webp",
    best: "Group yatras, office trips, big families", tag: "The whole gang", sample: ["Char Dham group", 0] },
  { id: "urbania", name: "Force Urbania", model: "Force Urbania", seats: 12, pax: "Premium group seating", bags: 10,
    img: "/img/fleet/urbania.webp", road: "/img/fleet/urbania-int.webp", inside: "/img/fleet/urbania-int.webp", sticker: "/img/gen/st-tempo.webp",
    best: "Premium groups, weddings, corporate", tag: "Business-class van", sample: ["Weddings & events", 0] },
];

export const PACKAGES = [
  { name: "Char Dham Yatra", sub: "Yamunotri · Gangotri · Kedarnath · Badrinath", days: 10, sedan: 40000, suv: 50000, img: "/img/gen/dham-kedarnath.webp", note: "Regular / high-season reference; peak dates quoted live" },
  { name: "Do Dham", sub: "Kedarnath + Badrinath", days: 5, sedan: 0, suv: 0, img: "/img/gen/dham-badrinath.webp", note: "Seasonal daily rate, quoted on WhatsApp" },
  { name: "Ek Dham", sub: "Any single Dham", days: 3, sedan: 14000, suv: 18500, img: "/img/gen/dham-gangotri.webp", note: "2–3 days, from" },
  { name: "Hills Trio", sub: "Mussoorie · Rishikesh · Haridwar", days: 5, sedan: 20000, suv: 25000, img: "/img/gen/pc-rishikesh.webp", note: "From" },
  { name: "Grand Uttarakhand", sub: "Mussoorie · Rishikesh · Haridwar · Corbett · Nainital", days: 7, sedan: 28500, suv: 35000, img: "/img/gen/pc-corbett.webp", note: "From" },
  { name: "Lakes & Kainchi Dham", sub: "Nainital · Bhimtal · Kainchi Dham", days: 4, sedan: 22000, suv: 27500, img: "/img/gen/pc-nainital.webp", note: "From Dehradun" },
  { name: "Snow Line", sub: "Auli · Joshimath · Badrinath", days: 5, sedan: 25000, suv: 31000, img: "/img/gen/pc-auli.webp", note: "From Dehradun" },
  { name: "Queen of Hills", sub: "Mussoorie from Dehradun", days: 3, sedan: 12000, suv: 15000, img: "/img/gen/pc-mussoorie.webp", note: "From" },
];

export const DHAMS = [
  { id: "yamunotri", name: "Yamunotri", alt: 3293, img: "/img/gen/dham-yamunotri.webp", deity: "Goddess Yamuna", access: "About 6 km walk from Janki Chatti", from: "Haridwar → Janki Chatti · 220 km" },
  { id: "gangotri", name: "Gangotri", alt: 3100, img: "/img/gen/dham-gangotri.webp", deity: "Goddess Ganga", access: "Road reaches the temple town", from: "Haridwar → Gangotri · 280 km" },
  { id: "kedarnath", name: "Kedarnath", alt: 3583, img: "/img/gen/dham-kedarnath.webp", deity: "Lord Shiva", access: "16–18 km trek from Gaurikund, or helicopter", from: "Haridwar → Sonprayag · 240 km" },
  { id: "badrinath", name: "Badrinath", alt: 3133, img: "/img/gen/dham-badrinath.webp", deity: "Lord Vishnu", access: "Road reaches the temple town", from: "Haridwar → Badrinath · 320 km" },
];

export const REVIEWS = [
  { name: "Balaji Premnath", trip: "Mountain travel", date: "May 2025", text: "Great communication, on time, cars were good and drivers were great focusing on safety especially on mountain roads." },
  { name: "Ameya Oke", trip: "Uttarakhand tour", date: "May 2025", text: "Our tour experience was fantastic. Our driver Buran was excellent and very helpful throughout the journey. Will recommend to family and friends." },
  { name: "Khabar Har Bar Ki", trip: "Haridwar → Auli", date: "Sep 2024", text: "The experience was very smooth. The driver knew all the hill routes well. Really good option for long hill trips and family travel." },
  { name: "Virendra Ganshin", trip: "Uttarakhand tour", date: "Jun 2025", text: "Everything was smooth from pickup to drop. Driver was polite, vehicle was clean and the journey was comfortable throughout." },
  { name: "Abad Khan", trip: "Rishikesh & Mussoorie", date: "Jun 2025", text: "Driver arrived on time, drove safely in the hills and the cab was clean and comfortable. Pricing was fair compared to other taxi services." },
  { name: "Prateek Joshi", trip: "8-day tour", date: "Dec 2024", text: "Amazing experience during my 8-day trip. The driver was extremely professional, polite, and ensured comfort throughout." },
  { name: "Loki Chauhan", trip: "Taxi service", date: "Dec 2024", text: "Exceptional service! The driver was punctual, friendly, and went above and beyond. 5 stars is not enough — they deserve 10!" },
  { name: "Ashutosh Kumar", trip: "Taxi service", date: "May 2025", text: "Smooth booking process with clear and simple details. Highly recommended for anyone who wants a trusted and safe cab service in Uttarakhand." },
];

export const PLACES = [
  { name: "Rishikesh", tag: "Rafting & ashrams", img: "/img/gen/pc-rishikesh.webp", photo: "/img/dest/rishikesh.webp", sticker: "/img/gen/st-raft.webp", from: ["Jolly Grant Airport", 2000] as [string, number] },
  { name: "Mussoorie", tag: "Queen of hills", img: "/img/gen/pc-mussoorie.webp", photo: "/img/dest/mussoorie.webp", sticker: "/img/gen/st-chai.webp", from: ["Dehradun", 2000] as [string, number] },
  { name: "Nainital", tag: "Lakes & boats", img: "/img/gen/pc-nainital.webp", photo: "/img/dest/nainital.webp", sticker: "/img/gen/st-boat.webp", from: ["Kathgodam", 2500] as [string, number] },
  { name: "Haridwar", tag: "Evening aarti", img: "/img/gen/pc-haridwar.webp", photo: "/img/dest/haridwar-rishikesh.webp", sticker: "/img/gen/st-bell.webp", from: ["Dehradun", 2200] as [string, number] },
  { name: "Auli", tag: "Snow & ropeway", img: "/img/gen/pc-auli.webp", photo: "/img/dest/auli.webp", sticker: "/img/gen/st-skier.webp", from: ["Dehradun", 9000] as [string, number] },
  { name: "Jim Corbett", tag: "Tiger country", img: "/img/gen/pc-corbett.webp", photo: "/img/dest/corbett.webp", sticker: "/img/gen/st-tiger.webp", from: ["Dehradun", 4000] as [string, number] },
];
