// Shared nutrient definitions, types and calculations (used by both server and client).

export const NUTRIENTS = [
  { key: "calories", label: "Calories", unit: "kcal", group: "macro" },
  { key: "protein", label: "Protein", unit: "g", group: "macro" },
  { key: "carbs", label: "Carbohydrates", unit: "g", group: "macro" },
  { key: "sugar", label: "Sugars", unit: "g", group: "macro" },
  { key: "fiber", label: "Fiber", unit: "g", group: "macro" },
  { key: "fat", label: "Fat", unit: "g", group: "macro" },
  { key: "satFat", label: "Saturated fat", unit: "g", group: "macro" },
  { key: "transFat", label: "Trans fat", unit: "g", group: "macro" },
  { key: "cholesterol", label: "Cholesterol", unit: "mg", group: "micro" },
  { key: "sodium", label: "Sodium", unit: "mg", group: "micro" },
  { key: "potassium", label: "Potassium", unit: "mg", group: "micro" },
  { key: "calcium", label: "Calcium", unit: "mg", group: "micro" },
  { key: "iron", label: "Iron", unit: "mg", group: "micro" },
  { key: "magnesium", label: "Magnesium", unit: "mg", group: "micro" },
  { key: "zinc", label: "Zinc", unit: "mg", group: "micro" },
  { key: "vitaminA", label: "Vitamin A", unit: "mcg", group: "micro" },
  { key: "vitaminC", label: "Vitamin C", unit: "mg", group: "micro" },
  { key: "vitaminD", label: "Vitamin D", unit: "mcg", group: "micro" },
  { key: "vitaminB12", label: "Vitamin B12", unit: "mcg", group: "micro" },
] as const;

export type NutrientKey = (typeof NUTRIENTS)[number]["key"];
export const NUTRIENT_KEYS = NUTRIENTS.map((n) => n.key) as NutrientKey[];

/** Values for any subset of nutrients. A missing key means "unknown", not zero. */
export type Nutrients = Partial<Record<NutrientKey, number>>;

export type FoodSource = "builtin" | "custom" | "label" | "openfoodfacts" | "ai";

export interface FoodUnit {
  label: string;
  grams: number;
}

/** A food as the UI sees it: nutrients are always per 100 g (or 100 ml). */
export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  source: FoodSource;
  basis: "g" | "ml";
  per100: Nutrients;
  units: FoodUnit[];
  imageId?: string;
  /** Set on saved foods: whether the viewer may delete it. */
  mine?: boolean;
}

export interface EntryDTO {
  id: string;
  userId: string;
  date: string;
  foodId: string;
  name: string;
  brand?: string;
  source: FoodSource;
  basis: "g" | "ml";
  amount: number;
  unitLabel: string;
  grams: number;
  per100: Nutrients;
  units: FoodUnit[];
  nutrients: Nutrients;
  imageId?: string;
  createdAt: string;
}

export interface UserDTO {
  id: string;
  name: string;
  gender: "male" | "female";
  dob: string;
  heightCm: number;
  weightKg: number;
  /** Preferred display units; values are always stored in cm and kg. */
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  activity: ActivityLevel;
  goal: Goal;
  calorieOverride?: number | null;
  color: string;
  createdAt: string;
  /** Only present on your own profile. */
  email?: string;
  phone?: string;
}

export const HEIGHT_UNITS = ["cm", "m", "ft"] as const;
export const WEIGHT_UNITS = ["kg", "lb"] as const;
export type HeightUnit = (typeof HEIGHT_UNITS)[number];
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;

/** Height in cm → feet and inches (inches rounded, carrying 12 in into a foot). */
export function cmToFeetInches(cm: number): { ft: number; inch: number } {
  const totalIn = Math.round(cm / CM_PER_INCH);
  return { ft: Math.floor(totalIn / 12), inch: totalIn % 12 };
}

export function formatHeight(cm: number, unit: HeightUnit = "cm"): string {
  if (unit === "m") return `${(cm / 100).toFixed(2)} m`;
  if (unit === "ft") {
    const { ft, inch } = cmToFeetInches(cm);
    return `${ft}′${inch}″`;
  }
  return `${Math.round(cm * 10) / 10} cm`;
}

export function formatWeight(kg: number, unit: WeightUnit = "kg"): string {
  return unit === "lb" ? `${Math.round(kg / KG_PER_LB)} lb` : `${Math.round(kg * 10) / 10} kg`;
}

export const ACTIVITY_LEVELS = {
  sedentary: { label: "Sedentary (little or no exercise)", factor: 1.2 },
  light: { label: "Light (exercise 1–3 days/week)", factor: 1.375 },
  moderate: { label: "Moderate (exercise 3–5 days/week)", factor: 1.55 },
  active: { label: "Active (exercise 6–7 days/week)", factor: 1.725 },
  veryActive: { label: "Very active (physical job / athlete)", factor: 1.9 },
} as const;
export type ActivityLevel = keyof typeof ACTIVITY_LEVELS;

export const GOALS = {
  lose: { label: "Lose weight (~0.5 kg/week)", delta: -500 },
  maintain: { label: "Maintain weight", delta: 0 },
  gain: { label: "Gain weight (~0.25 kg/week)", delta: 300 },
} as const;
export type Goal = keyof typeof GOALS;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Scale per-100 values to an amount in grams (or ml). */
export function scaleNutrients(per100: Nutrients, grams: number): Nutrients {
  const out: Nutrients = {};
  for (const key of NUTRIENT_KEYS) {
    const v = per100[key];
    if (typeof v === "number" && Number.isFinite(v)) out[key] = round1((v * grams) / 100);
  }
  return out;
}

export interface Totals {
  values: Record<NutrientKey, number>;
  /** How many entries had no data for each nutrient (so the total is a lower bound). */
  missing: Record<NutrientKey, number>;
}

export function sumNutrients(list: Nutrients[]): Totals {
  const values = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Record<NutrientKey, number>;
  const missing = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Record<NutrientKey, number>;
  for (const n of list) {
    for (const key of NUTRIENT_KEYS) {
      const v = n[key];
      if (typeof v === "number") values[key] += v;
      else missing[key] += 1;
    }
  }
  for (const key of NUTRIENT_KEYS) values[key] = round1(values[key]);
  return { values, missing };
}

export function ageFromDob(dob: string, today = new Date()): number {
  const d = new Date(dob);
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return Math.max(0, age);
}

export interface Target {
  value: number;
  /** "min" = try to reach it, "max" = stay under it. */
  kind: "min" | "max";
}
export type Targets = Partial<Record<NutrientKey, Target>>;

export interface TargetInfo {
  bmr: number;
  tdee: number;
  targets: Targets;
  approximate: boolean;
}

/**
 * Daily targets: Mifflin-St Jeor BMR × activity factor ± goal adjustment for calories,
 * then macro splits and adult reference intakes (US DRIs) for micronutrients.
 */
export function computeTargets(u: Pick<UserDTO, "gender" | "dob" | "heightCm" | "weightKg" | "activity" | "goal" | "calorieOverride">): TargetInfo {
  const age = ageFromDob(u.dob);
  const male = u.gender === "male";
  const bmr = 10 * u.weightKg + 6.25 * u.heightCm - 5 * age + (male ? 5 : -161);
  const tdee = bmr * (ACTIVITY_LEVELS[u.activity]?.factor ?? 1.2);
  const minCalories = male ? 1500 : 1200;
  const calories = u.calorieOverride
    ? u.calorieOverride
    : Math.max(minCalories, Math.round((tdee + (GOALS[u.goal]?.delta ?? 0)) / 10) * 10);

  const protein = Math.round(u.weightKg * (u.goal === "maintain" ? 1.0 : 1.4));
  const fat = Math.round((calories * 0.3) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  const older = age > 50;

  const targets: Targets = {
    calories: { value: calories, kind: "min" },
    protein: { value: protein, kind: "min" },
    carbs: { value: carbs, kind: "min" },
    fat: { value: fat, kind: "min" },
    fiber: { value: Math.round((calories / 1000) * 14), kind: "min" },
    sugar: { value: Math.round((calories * 0.1) / 4), kind: "max" },
    satFat: { value: Math.round((calories * 0.1) / 9), kind: "max" },
    transFat: { value: 2, kind: "max" },
    cholesterol: { value: 300, kind: "max" },
    sodium: { value: 2300, kind: "max" },
    potassium: { value: male ? 3400 : 2600, kind: "min" },
    calcium: { value: older && !male ? 1200 : age > 70 ? 1200 : 1000, kind: "min" },
    iron: { value: !male && !older ? 18 : 8, kind: "min" },
    magnesium: { value: male ? 420 : 320, kind: "min" },
    zinc: { value: male ? 11 : 8, kind: "min" },
    vitaminA: { value: male ? 900 : 700, kind: "min" },
    vitaminC: { value: male ? 90 : 75, kind: "min" },
    vitaminD: { value: age > 70 ? 20 : 15, kind: "min" },
    vitaminB12: { value: 2.4, kind: "min" },
  };
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), targets, approximate: age < 18 };
}

/** Local calendar date as YYYY-MM-DD (avoids UTC shifting the day). */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
}

export function isDateKey(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

/** Keep only finite, non-negative numbers for known nutrient keys. */
export function cleanNutrients(input: unknown): Nutrients {
  const out: Nutrients = {};
  if (!input || typeof input !== "object") return out;
  for (const key of NUTRIENT_KEYS) {
    const raw = (input as Record<string, unknown>)[key];
    const v = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[key] = round1(v);
  }
  return out;
}

export function formatNumber(n: number, unit?: string): string {
  const v = n >= 100 ? Math.round(n) : round1(n);
  return unit ? `${v} ${unit}` : String(v);
}
