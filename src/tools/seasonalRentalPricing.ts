export type RentalSeasonKey = 'off-season' | 'regular-yatra' | 'peak-yatra' | 'special-demand';

export interface RentalSeason {
  key: RentalSeasonKey;
  label: string;
  shortLabel: string;
  dateLabel: string;
  description: string;
  dynamic: boolean;
}

export interface RentalVehicleRate {
  key: string;
  vehicle: string;
  capacity: string;
  regularRate: number | null;
  offSeasonRate: number | null;
  availability: 'core' | 'on-request';
  note?: string;
}

export interface MinimumBillingRule {
  key: string;
  yatra: string;
  minimumDays: number;
  note: string;
}

/**
 * 2026 seasonal daily rental pricing used across Uttarakhand Cab 24/7.
 *
 * These are daily vehicle-rental rates. They are intentionally separate from
 * fixed point-to-point route fares in priceData.ts.
 *
 * May–June is a live-quote window because vehicle supply and pilgrimage demand
 * move too quickly for one static public number to be reliable.
 */
export const RENTAL_SEASONS: readonly RentalSeason[] = [
  {
    key: 'off-season',
    label: 'Off Season / Lower-Demand Dates',
    shortLabel: 'Off Season',
    dateLabel: '1 Jan–31 Mar, 16 Jul–31 Aug, 1 Nov–15 Dec 2026',
    description: 'Lower-demand base-rate windows for standard routes, subject to availability. Snow destinations, long weekends and notified special-demand dates can require a separate live quote.',
    dynamic: false,
  },
  {
    key: 'regular-yatra',
    label: 'Regular Yatra / High Season',
    shortLabel: 'Regular Yatra',
    dateLabel: '1–30 Apr, 1–15 Jul, 1 Sep–31 Oct, 16–23 Dec 2026',
    description: 'The standard published 2026 daily rental reference outside the May–June Yatra peak and listed special-demand dates. September–October can still be busy after the monsoon, so early confirmation is recommended.',
    dynamic: false,
  },
  {
    key: 'peak-yatra',
    label: 'Peak Yatra Demand / Live Quote',
    shortLabel: 'May–June Peak',
    dateLabel: '1 May–30 Jun 2026',
    description: 'Peak summer and pilgrimage demand. Vehicle supply changes quickly, so the final daily-rental and multi-day package fare is confirmed live before booking.',
    dynamic: true,
  },
  {
    key: 'special-demand',
    label: 'Holiday & Special-Demand Dates',
    shortLabel: 'Special Demand',
    dateLabel: '24–31 Dec 2026; selected long weekends and destination-specific snow dates',
    description: 'Christmas and New Year travel, selected long weekends, and snow-demand routes such as Auli or Chopta may need a live daily-rental quote. This override applies to daily rentals and multi-day packages, not automatically to published fixed one-way route fares.',
    dynamic: true,
  },
] as const;

export const DAILY_RENTAL_RATES: readonly RentalVehicleRate[] = [
  { key: 'maruti-swift', vehicle: 'Maruti Swift', capacity: '3–4 passengers', regularRate: 3500, offSeasonRate: 3000, availability: 'on-request' },
  { key: 'swift-dzire', vehicle: 'Swift Dzire', capacity: '3–4 passengers', regularRate: 4000, offSeasonRate: 3500, availability: 'core' },
  { key: 'hyundai-aura', vehicle: 'Hyundai Aura', capacity: '3–4 passengers', regularRate: 4000, offSeasonRate: 3500, availability: 'core' },
  { key: 'mahindra-bolero', vehicle: 'Mahindra Bolero', capacity: '6–7 passengers', regularRate: 4500, offSeasonRate: 4000, availability: 'on-request' },
  { key: 'maruti-ertiga', vehicle: 'Maruti Ertiga', capacity: '5–6 passengers', regularRate: 5000, offSeasonRate: 4500, availability: 'core' },
  { key: 'toyota-innova', vehicle: 'Toyota Innova', capacity: '5–6 passengers', regularRate: 6000, offSeasonRate: 4500, availability: 'on-request' },
  { key: 'innova-crysta', vehicle: 'Toyota Innova Crysta', capacity: '5–6 passengers', regularRate: 6500, offSeasonRate: 5500, availability: 'core' },
  { key: 'innova-hycross', vehicle: 'Toyota Innova Hycross', capacity: '5–6 passengers', regularRate: 7000, offSeasonRate: 6000, availability: 'on-request' },
  { key: 'urbania-10', vehicle: 'Force Urbania 10 Seater', capacity: '9–10 passengers', regularRate: null, offSeasonRate: null, availability: 'core', note: 'Quoted by itinerary and vehicle configuration.' },
  { key: 'tempo-12', vehicle: 'Tempo Traveller 12 Seater', capacity: '12 passengers', regularRate: 8000, offSeasonRate: 7000, availability: 'core' },
  { key: 'urbania-16', vehicle: 'Force Urbania 16 Seater', capacity: '16 passengers', regularRate: null, offSeasonRate: null, availability: 'core', note: 'Quoted by itinerary and vehicle configuration.' },
  { key: 'tempo-16', vehicle: 'Tempo Traveller 16 Seater', capacity: '16 passengers', regularRate: 9500, offSeasonRate: 8000, availability: 'core' },
  { key: 'tempo-20', vehicle: 'Tempo Traveller 20 Seater', capacity: '20 passengers', regularRate: 12000, offSeasonRate: 9500, availability: 'on-request' },
  { key: 'mini-coach-27', vehicle: 'Mini Coach 27 Seater', capacity: '22–27 passengers', regularRate: null, offSeasonRate: null, availability: 'on-request', note: 'Quoted after route, passenger and luggage review.' },
] as const;

export const YATRA_MINIMUM_BILLING_RULES: readonly MinimumBillingRule[] = [
  {
    key: 'char-dham',
    yatra: 'Char Dham — Yamunotri, Gangotri, Kedarnath & Badrinath',
    minimumDays: 10,
    note: 'Standard circuit benchmark from Haridwar / Dehradun region.',
  },
  {
    key: 'kedarnath-badrinath',
    yatra: 'Do Dham — Kedarnath & Badrinath',
    minimumDays: 5,
    note: 'Minimum billing benchmark for the complete road circuit.',
  },
  {
    key: 'gangotri-badrinath',
    yatra: 'Do Dham — Gangotri & Badrinath',
    minimumDays: 7,
    note: 'Minimum billing benchmark due to the cross-Garhwal road circuit.',
  },
  {
    key: 'gangotri-kedarnath-badrinath',
    yatra: 'Teen Dham — Gangotri, Kedarnath & Badrinath',
    minimumDays: 8,
    note: 'Minimum billing benchmark for the three-shrine road circuit.',
  },
] as const;

export const SEASONAL_RENTAL_RATE_LAST_UPDATED = '2026-11-08';

export function formatDailyRentalRate(rate: number | null): string {
  return rate === null ? 'Live quote' : `₹${rate.toLocaleString('en-IN')}/day`;
}

export function isPublishedRentalDate(isoDate: string): boolean {
  if (!/^2026-\d{2}-\d{2}$/.test(isoDate)) return false;
  const date = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === isoDate;
}

export function getRentalSeasonForIsoDate(isoDate: string): RentalSeason | null {
  if (!isPublishedRentalDate(isoDate)) return null;
  if (isoDate >= '2026-12-24' && isoDate <= '2026-12-31') {
    return RENTAL_SEASONS.find((season) => season.key === 'special-demand')!;
  }
  if (isoDate >= '2026-05-01' && isoDate <= '2026-06-30') {
    return RENTAL_SEASONS.find((season) => season.key === 'peak-yatra')!;
  }

  const offSeason =
    (isoDate >= '2026-01-01' && isoDate <= '2026-03-31') ||
    (isoDate >= '2026-07-16' && isoDate <= '2026-08-31') ||
    (isoDate >= '2026-11-01' && isoDate <= '2026-12-15');

  if (offSeason) {
    return RENTAL_SEASONS.find((season) => season.key === 'off-season')!;
  }

  return RENTAL_SEASONS.find((season) => season.key === 'regular-yatra')!;
}

export function getRentalVehicleRateForSeason(
  vehicle: RentalVehicleRate,
  season: RentalSeasonKey,
): number | null {
  if (season === 'peak-yatra' || season === 'special-demand') return null;
  return season === 'off-season' ? vehicle.offSeasonRate : vehicle.regularRate;
}

export function getRentalVehicleRate(vehicleKey: string): RentalVehicleRate | null {
  return DAILY_RENTAL_RATES.find((vehicle) => vehicle.key === vehicleKey) ?? null;
}

export function getRegularRentalRate(vehicleKey: string): number | null {
  return getRentalVehicleRate(vehicleKey)?.regularRate ?? null;
}

export function regularRentalPackageFare(vehicleKey: string, days: number): number {
  const rate = getRegularRentalRate(vehicleKey);
  if (rate === null) {
    throw new Error(`[seasonalRentalPricing] No published regular daily rate for ${vehicleKey}`);
  }
  return rate * days;
}

/** Inclusive trip dates. Cross-season itineraries require a written quote. */
export function getRentalSeasonForTrip(startDate: string, endDate: string): RentalSeason | null {
  const season = getRentalSeasonForIsoDate(startDate);
  if (!season || !isPublishedRentalDate(endDate) || endDate < startDate) return null;
  for (let day = new Date(`${startDate}T00:00:00Z`); day.toISOString().slice(0, 10) <= endDate; day.setUTCDate(day.getUTCDate() + 1)) {
    if (getRentalSeasonForIsoDate(day.toISOString().slice(0, 10))?.key !== season.key) return null;
  }
  return season;
}

/** A daily price needs a unit and explicit seasonal validity, not a bare Offer price. */
export function rentalPriceSpecifications(rate: number, season: 'off-season' | 'regular-yatra') {
  const windows = season === 'off-season'
    ? [['2026-01-01', '2026-03-31'], ['2026-07-16', '2026-08-31'], ['2026-11-01', '2026-12-15']]
    : [['2026-04-01', '2026-04-30'], ['2026-07-01', '2026-07-15'], ['2026-09-01', '2026-10-31'], ['2026-12-16', '2026-12-23']];
  return windows.map(([validFrom, validThrough]) => ({
    '@type': 'UnitPriceSpecification', price: rate, priceCurrency: 'INR',
    unitCode: 'DAY', unitText: 'day',
    referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' },
    validFrom, validThrough,
  }));
}
