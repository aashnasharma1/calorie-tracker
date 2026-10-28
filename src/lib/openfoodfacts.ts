import type { FoodItem, FoodUnit, NutrientKey, Nutrients } from "./nutrients";

// Open Food Facts: free, crowd-sourced packaged-food database (no API key needed).
const OFF_BASE = "https://world.openfoodfacts.org";
const OFF_SEARCH = "https://search.openfoodfacts.org/search";
const USER_AGENT = "FamilyCalorieTracker/1.0 (personal use)";
const FIELDS = "code,product_name,brands,nutriments,serving_quantity,serving_size,nutrition_data_per,quantity";

interface OffProduct {
  code?: string;
  product_name?: string;
  brands?: string | string[];
  nutriments?: Record<string, number | string>;
  serving_quantity?: number | string;
  serving_size?: string;
}

// [our key, OFF key, multiplier from OFF's grams to our unit]
const MAP: [NutrientKey, string, number][] = [
  ["protein", "proteins", 1],
  ["carbs", "carbohydrates", 1],
  ["sugar", "sugars", 1],
  ["fiber", "fiber", 1],
  ["fat", "fat", 1],
  ["satFat", "saturated-fat", 1],
  ["transFat", "trans-fat", 1],
  ["cholesterol", "cholesterol", 1000],
  ["sodium", "sodium", 1000],
  ["potassium", "potassium", 1000],
  ["calcium", "calcium", 1000],
  ["iron", "iron", 1000],
  ["magnesium", "magnesium", 1000],
  ["zinc", "zinc", 1000],
  ["vitaminA", "vitamin-a", 1e6],
  ["vitaminC", "vitamin-c", 1000],
  ["vitaminD", "vitamin-d", 1e6],
  ["vitaminB12", "vitamin-b12", 1e6],
];

function num(v: unknown): number | undefined {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

export function offToFood(p: OffProduct): FoodItem | null {
  const n = p.nutriments ?? {};
  let kcal = num(n["energy-kcal_100g"]);
  if (kcal === undefined) {
    const kj = num(n["energy-kj_100g"]) ?? num(n["energy_100g"]);
    if (kj !== undefined) kcal = kj / 4.184;
  }
  if (kcal === undefined || !p.product_name) return null;

  const per100: Nutrients = { calories: Math.round(kcal) };
  for (const [key, offKey, mult] of MAP) {
    const v = num(n[`${offKey}_100g`]);
    if (v !== undefined) per100[key] = Math.round(v * mult * 10) / 10;
  }
  if (per100.sodium === undefined) {
    const salt = num(n["salt_100g"]);
    if (salt !== undefined) per100.sodium = Math.round(salt * 400); // 1 g salt ≈ 400 mg sodium
  }

  const isLiquid = /ml|cl|l\b/i.test(p.serving_size ?? "") && !/g\b/i.test(p.serving_size ?? "");
  const units: FoodUnit[] = [];
  const serving = num(p.serving_quantity);
  if (serving && serving > 0) units.push({ label: `1 serving (${p.serving_size || `${serving} g`})`, grams: serving });

  return {
    id: `off:${p.code}`,
    name: p.product_name.trim(),
    brand: (Array.isArray(p.brands) ? p.brands[0] : p.brands?.split(",")[0])?.trim() || undefined,
    source: "openfoodfacts",
    basis: isLiquid ? "ml" : "g",
    per100,
    units,
  };
}

async function offFetch(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(12000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts returned ${res.status}`);
  return res.json();
}

export async function searchOpenFoodFacts(q: string): Promise<FoodItem[]> {
  const data = (await offFetch(`${OFF_SEARCH}?q=${encodeURIComponent(q)}&page_size=25&fields=${FIELDS}`)) as { hits?: OffProduct[] } | null;
  return (data?.hits ?? []).map(offToFood).filter((f): f is FoodItem => f !== null);
}

export async function lookupBarcode(code: string): Promise<FoodItem | null> {
  const data = (await offFetch(`${OFF_BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`)) as {
    status?: number;
    product?: OffProduct;
  } | null;
  if (data?.status !== 1 || !data.product) return null;
  return offToFood({ ...data.product, code });
}
