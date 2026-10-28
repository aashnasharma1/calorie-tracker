import mongoose from "mongoose";
import { HttpError, handler, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Food, foodToItem } from "@/lib/models";
import { cleanNutrients } from "@/lib/nutrients";
import { cleanUnits } from "../entries/validate";

// GET → all saved foods ("My foods"), newest first
export const GET = handler(async () => {
  const me = await requireUser();
  const foods = await Food.find().sort({ createdAt: -1 }).limit(500).lean();
  return Response.json(foods.map((f) => foodToItem(f, me)));
});

// POST { name, brand, basis, per100, units, imageId, source } → save a food for reuse
export const POST = handler(async (req: Request) => {
  const me = await requireUser();
  const body = await readJson(req);
  const name = String(body.name ?? "").trim();
  if (!name) throw new HttpError(400, "Name is required");
  const per100 = cleanNutrients(body.per100);
  if (per100.calories === undefined) throw new HttpError(400, "Calories are required");
  const source = ["custom", "label", "openfoodfacts", "ai"].includes(String(body.source)) ? String(body.source) : "custom";

  const food = await Food.create({
    name: name.slice(0, 200),
    brand: body.brand ? String(body.brand).trim().slice(0, 120) : undefined,
    source,
    basis: body.basis === "ml" ? "ml" : "g",
    per100,
    units: cleanUnits(body.units),
    createdBy: me,
    imageId: typeof body.imageId === "string" && mongoose.isValidObjectId(body.imageId) ? body.imageId : undefined,
  });
  return Response.json(foodToItem(food.toObject(), me), { status: 201 });
});
