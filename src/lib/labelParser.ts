import type { NutrientKey, Nutrients } from "./nutrients";

// Turns raw OCR text from a nutrition label into numbers. OCR is noisy, so every value
// it finds is shown to the user for checking before it is saved.

const PATTERNS: [NutrientKey, RegExp][] = [
  ["satFat", /saturated|sat\.?\s*fat|saturates/i],
  ["transFat", /trans/i],
  ["sugar", /sugar/i],
  ["fiber", /fib(re|er)|dietary/i],
  ["protein", /prote/i],
  ["carbs", /carbo|carb\b/i],
  ["cholesterol", /cholest/i],
  ["sodium", /sodium/i],
  ["potassium", /potass/i],
  ["calcium", /calcium/i],
  ["iron", /\biron\b/i],
  ["magnesium", /magnes/i],
  ["zinc", /\bzinc\b/i],
  ["vitaminA", /vit(amin)?\.?\s*a\b/i],
  ["vitaminC", /vit(amin)?\.?\s*c\b/i],
  ["vitaminD", /vit(amin)?\.?\s*d\b/i],
  ["vitaminB12", /b\s*12/i],
  ["fat", /\bfat\b|total fat|\blipid/i],
];

const NUM = /(\d+(?:[.,]\d+)?)\s*(kcal|kj|mg|mcg|µg|ug|g|%)?/gi;

function toNumber(s: string) {
  return Number(s.replace(",", "."));
}

export interface ParsedLabel {
  values: Nutrients;
  valuesPer: "100" | "serving";
  servingSize: number | null;
  basis: "g" | "ml";
}

export function parseLabelText(text: string): ParsedLabel {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const values: Nutrients = {};
  const lower = text.toLowerCase();
  const valuesPer = /(per|\/)\s*100\s*(g|ml|gm)/.test(lower) ? "100" : "serving";
  const basis = /100\s*ml/.test(lower) ? "ml" : "g";

  let servingSize: number | null = null;
  const serving = lower.match(/serv(ing|e)\s*size[^\d]*(\d+(?:[.,]\d+)?)\s*(g|ml)/);
  if (serving) servingSize = toNumber(serving[2]);

  for (const line of lines) {
    // Energy: prefer kcal, fall back to kJ.
    if (/energy|calorie|kcal/i.test(line) && values.calories === undefined) {
      const kcal = line.match(/(\d+(?:[.,]\d+)?)\s*k?cal/i);
      const kj = line.match(/(\d+(?:[.,]\d+)?)\s*kj/i);
      if (kcal) values.calories = toNumber(kcal[1]);
      else if (kj) values.calories = Math.round(toNumber(kj[1]) / 4.184);
      else {
        const n = line.match(/(\d+(?:[.,]\d+)?)/);
        if (n) values.calories = toNumber(n[1]);
      }
      continue;
    }

    for (const [key, re] of PATTERNS) {
      if (!re.test(line)) continue;
      if (key === "fat" && /saturated|trans|sat\.?\s*fat/i.test(line)) continue;
      if (values[key] !== undefined) break;
      const label = line.match(re);
      const rest = label ? line.slice((label.index ?? 0) + label[0].length) : line;
      const matches = [...rest.matchAll(NUM)].filter((m) => m[2] !== "%");
      if (!matches.length) break;
      const [, raw, unitRaw] = matches[0];
      let v = toNumber(raw);
      const unit = (unitRaw ?? "").toLowerCase();
      const wantsMg = ["cholesterol", "sodium", "potassium", "calcium", "iron", "magnesium", "zinc", "vitaminC"].includes(key);
      const wantsMcg = ["vitaminA", "vitaminD", "vitaminB12"].includes(key);
      if (wantsMg && unit === "g") v *= 1000;
      if (wantsMcg && unit === "mg") v *= 1000;
      if (!wantsMg && !wantsMcg && unit === "mg") v /= 1000;
      values[key] = Math.round(v * 10) / 10;
      break;
    }

    // Salt → sodium when no sodium line exists.
    if (/\bsalt\b/i.test(line) && values.sodium === undefined) {
      const m = line.match(/(\d+(?:[.,]\d+)?)\s*(mg|g)?/i);
      if (m) {
        const grams = m[2]?.toLowerCase() === "mg" ? toNumber(m[1]) / 1000 : toNumber(m[1]);
        values.sodium = Math.round(grams * 400);
      }
    }
  }

  return { values, valuesPer, servingSize, basis };
}
