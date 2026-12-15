import pairs from "../content/data/published-fares.json" with { type: "json" };

// Same published prices for the finder, booking suggestions and route checker.
export const ROUTES: [string, string, number, string, number, number, number][] =
  pairs.map(p => [p.from, p.to, p.distance, p.duration, p.sedan, p.suv, p.innova]);
