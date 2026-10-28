import Anthropic from "@anthropic-ai/sdk";
import { NUTRIENTS, cleanNutrients, type Nutrients } from "./nutrients";

// Optional Claude features: reading nutrition labels from photos and estimating free-text meals.
// Enabled only when ANTHROPIC_API_KEY is set in .env.local.

const MODEL = "claude-opus-5-5";

export function aiEnabled(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic();
  return client;
}

const nullableNumber = { anyOf: [{ type: "number" }, { type: "null" }] };
const nutrientProps = Object.fromEntries(NUTRIENTS.map((n) => [n.key, nullableNumber]));
const nutrientsSchema = {
  type: "object",
  properties: nutrientProps,
  required: NUTRIENTS.map((n) => n.key),
  additionalProperties: false,
};
const UNIT_GUIDE = NUTRIENTS.map((n) => `${n.key} (${n.unit})`).join(", ");

export interface LabelResult {
  productName: string;
  brand: string | null;
  basis: "g" | "ml";
  valuesPer: "100" | "serving";
  servingSize: number | null;
  values: Nutrients;
  notes: string | null;
}

export interface EstimateResult {
  name: string;
  basis: "g" | "ml";
  totalGrams: number;
  per100: Nutrients;
  assumptions: string;
}

async function runStructured(
  content: Anthropic.Beta.Messages.BetaContentBlockParam[],
  schema: Record<string, unknown>,
): Promise<unknown> {
  const response = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") {
    throw new Error("Claude declined to read this request. Please enter the values manually.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Claude's answer was cut off. Please try again.");
  }
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("Claude returned no data.");
  return JSON.parse(text.text);
}

export async function readNutritionLabel(imageBase64: string, mediaType: "image/jpeg" | "image/png" | "image/webp"): Promise<LabelResult> {
  const schema = {
    type: "object",
    properties: {
      productName: { type: "string" },
      brand: { anyOf: [{ type: "string" }, { type: "null" }] },
      basis: { type: "string", enum: ["g", "ml"] },
      valuesPer: { type: "string", enum: ["100", "serving"] },
      servingSize: nullableNumber,
      values: nutrientsSchema,
      notes: { anyOf: [{ type: "string" }, { type: "null" }] },
    },
    required: ["productName", "brand", "basis", "valuesPer", "servingSize", "values", "notes"],
    additionalProperties: false,
  };

  const prompt = `This photo shows a food product's nutrition facts label (and possibly its packaging).
Read the label and extract the nutrition values.

- If the label has a "per 100 g" or "per 100 ml" column, use it and set valuesPer to "100". Otherwise use the per-serving column and set valuesPer to "serving".
- basis is "ml" for liquids labelled per 100 ml, otherwise "g".
- servingSize is the serving size in grams (or ml) if printed, else null.
- Give values in these units: ${UNIT_GUIDE}.
  Convert where needed: kJ → kcal (÷ 4.184), salt → sodium (salt g × 400 = sodium mg), g → mg, IU vitamin D → mcg (÷ 40), IU vitamin A → mcg RAE (× 0.3).
- Use null for anything not printed on the label. Never guess values that are not shown.
- productName: the product name if visible, otherwise a short description like "Packaged biscuits".
- notes: anything the user should double-check (blurry digits, unusual units), else null.`;

  const raw = (await runStructured(
    [
      { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
      { type: "text", text: prompt },
    ],
    schema,
  )) as Omit<LabelResult, "values"> & { values: unknown };

  return { ...raw, values: cleanNutrients(raw.values) };
}

export async function estimateFood(description: string): Promise<EstimateResult> {
  const schema = {
    type: "object",
    properties: {
      name: { type: "string" },
      basis: { type: "string", enum: ["g", "ml"] },
      totalGrams: { type: "number" },
      per100: nutrientsSchema,
      assumptions: { type: "string" },
    },
    required: ["name", "basis", "totalGrams", "per100", "assumptions"],
    additionalProperties: false,
  };

  const prompt = `Estimate the nutrition of this food as eaten: "${description}"

- name: a short name for the dish.
- totalGrams: your best estimate of the total weight (grams, or ml for drinks) of the portion described. If no quantity is given, assume one typical serving.
- per100: nutrition per 100 g (or 100 ml) of the food as prepared, in these units: ${UNIT_GUIDE}. Use standard references (USDA, Indian Food Composition Tables) and typical home recipes. Use null for any nutrient you cannot reasonably estimate.
- assumptions: one or two short sentences on the recipe and portion you assumed.`;

  const raw = (await runStructured([{ type: "text", text: prompt }], schema)) as Omit<EstimateResult, "per100"> & { per100: unknown };
  return { ...raw, per100: cleanNutrients(raw.per100) };
}
