import { HttpError } from "@/lib/api";
import { cleanNutrients, scaleNutrients, type FoodUnit } from "@/lib/nutrients";

export function cleanUnits(input: unknown): FoodUnit[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((u) => ({ label: String(u?.label ?? "").slice(0, 60), grams: Number(u?.grams) }))
    .filter((u) => u.label && u.grams > 0 && u.grams < 100000);
}

/** Resolve "amount + unit" to grams and compute the nutrients eaten. */
export function computePortion(per100Raw: unknown, unitsRaw: unknown, amountRaw: unknown, unitLabelRaw: unknown, basis: "g" | "ml") {
  const amount = Number(amountRaw);
  if (!(amount > 0 && amount < 100000)) throw new HttpError(400, "Amount must be a positive number");
  const per100 = cleanNutrients(per100Raw);
  const units = cleanUnits(unitsRaw);
  const unitLabel = String(unitLabelRaw || basis);

  let grams: number;
  if (unitLabel === "g" || unitLabel === "ml") grams = amount;
  else {
    const unit = units.find((u) => u.label === unitLabel);
    if (!unit) throw new HttpError(400, `Unknown unit "${unitLabel}"`);
    grams = amount * unit.grams;
  }
  grams = Math.round(grams * 10) / 10;
  return { amount, unitLabel, grams, per100, units, nutrients: scaleNutrients(per100, grams) };
}
