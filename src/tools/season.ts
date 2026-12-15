import { DAILY_RENTAL_RATES, getRentalSeasonForTrip, getRentalVehicleRateForSeason, formatDailyRentalRate } from "./seasonalRentalPricing";
export function mountSeason(host: HTMLElement) {
  const start = host.querySelector<HTMLInputElement>("#rental-start-date")!;
  const end = host.querySelector<HTMLInputElement>("#rental-end-date")!;
  const output = host.querySelector("output")!;
  host.addEventListener("input", () => {
    end.min = start.value || start.min;
    const season = getRentalSeasonForTrip(start.value, end.value || start.value);
    if (!season || season.dynamic) {
      output.textContent = !start.value ? "Choose a start date." :
        end.value && end.value < start.value ? "Choose an end date on or after your start date." :
        "Please request a written quote for these dates. Published daily rates do not apply.";
      return;
    }
    output.textContent = season.label;
    for (const v of DAILY_RENTAL_RATES) {
      if (!["swift-dzire","hyundai-aura","maruti-ertiga","innova-crysta","tempo-12","urbania-10"].includes(v.key)) continue;
      const row = document.createElement("div");
      row.textContent = v.vehicle + " · " + formatDailyRentalRate(getRentalVehicleRateForSeason(v, season.key));
      output.append(row);
    }
  });
}
