/**
 * Shared canonical names for the published fare registry and fare checker.
 *
 * Keep this module data-only and dependency-free so it is safe to import from
 * both server-side pricing code and the client-side FareCalculator.
 */

const FARE_LOCATION_DISPLAY_ALIASES: Record<string, string> = {
  'Mussoorie (Queen of Hills)': 'Mussoorie',
  'Nainital (Lake District)': 'Nainital',
  'Govindghat (Valley of Flowers Base)': 'Govindghat',
  'Jim Corbett National Park': 'Jim Corbett',
  'Gaurikund (Kedarnath)': 'Kedarnath (Gaurikund)',
  Kedarnath: 'Kedarnath (Gaurikund)',
  Yamunotri: 'Yamunotri (Janki Chatti)',
  'Yamunotri (Janki Chatti)': 'Yamunotri (Janki Chatti)',
};

function basicNormalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

const NORMALIZED_FARE_LOCATION_ALIASES = Object.fromEntries(
  Object.entries(FARE_LOCATION_DISPLAY_ALIASES).map(([alias, canonical]) => [
    basicNormalize(alias),
    basicNormalize(canonical),
  ]),
) as Record<string, string>;

/** Preserve the existing display-label behavior used by the published registry. */
export function displayFareLocationLabel(value: string): string {
  return FARE_LOCATION_DISPLAY_ALIASES[value] ?? value;
}

/** Normalize query/input names to the same canonical labels used by the registry. */
export function normalizeFareLocation(value: string): string {
  const normalized = basicNormalize(value);
  return NORMALIZED_FARE_LOCATION_ALIASES[normalized] ?? normalized;
}
