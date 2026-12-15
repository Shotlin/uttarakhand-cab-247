import pairs from "../../content/data/published-fares.json";
import { normalizeFareLocation as normalize } from "./fareLocationNames";

// Original getPublishedRoutePairs() snapshot. Only expand confirmed two-way fares.
export const directions = pairs.flatMap(p => p.sameBothWays
  ? [p, { ...p, from: p.to, to: p.from }] : [p]);
export function matchFare(from: string, to: string) {
  return directions.find(p => normalize(p.from) === normalize(from) && normalize(p.to) === normalize(to));
}
export const slugOf = (from: string, to: string) =>
  [from, to].map(s => s.replace(/ \(.*\)$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")).join("-to-");
