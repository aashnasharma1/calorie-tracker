import mongoose from "mongoose";
import { HttpError, handler, objectId, readJson } from "@/lib/api";
import { requireSelf, requireUser } from "@/lib/auth";
import { Entry, User, entryToDTO } from "@/lib/models";
import { isDateKey, type FoodItem } from "@/lib/nutrients";
import { computePortion } from "../../../entries/validate";

type Ctx = { params: Promise<{ id: string }> };

// GET ?date=YYYY-MM-DD → that day's entries
// GET ?recent=1        → this user's most recently logged distinct foods (for quick re-adding)
export const GET = handler(async (req: Request, { params }: Ctx) => {
  await requireUser(); // any family member may view
  const userId = objectId((await params).id);
  const url = new URL(req.url);

  if (url.searchParams.get("recent")) {
    const recent = await Entry.aggregate([
      { $match: { userId } },
      { $sort: { createdAt: -1 } },
      { $limit: 200 },
      { $group: { _id: "$foodId", doc: { $first: "$$ROOT" } } },
      { $replaceRoot: { newRoot: "$doc" } },
      { $sort: { createdAt: -1 } },
      { $limit: 15 },
    ]);
    return Response.json(recent.map(entryToDTO));
  }

  const date = url.searchParams.get("date");
  if (!isDateKey(date)) throw new HttpError(400, "date=YYYY-MM-DD is required");
  const entries = await Entry.find({ userId, date }).sort({ createdAt: 1 }).lean();
  return Response.json(entries.map(entryToDTO));
});

export const POST = handler(async (req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const userId = objectId((await params).id);
  requireSelf(me, userId);
  if (!(await User.exists({ _id: userId }))) throw new HttpError(404, "User not found");

  const body = await readJson<{ date?: string; food?: FoodItem; amount?: number; unitLabel?: string }>(req);
  if (!isDateKey(body.date)) throw new HttpError(400, "date=YYYY-MM-DD is required");
  const food = body.food;
  if (!food?.name || !food.id) throw new HttpError(400, "food is required");
  const basis = food.basis === "ml" ? "ml" : "g";

  const portion = computePortion(food.per100, food.units, body.amount, body.unitLabel, basis);
  const entry = await Entry.create({
    userId,
    date: body.date,
    foodId: String(food.id).slice(0, 120),
    name: String(food.name).slice(0, 200),
    brand: food.brand ? String(food.brand).slice(0, 120) : undefined,
    source: food.source,
    basis,
    ...portion,
    imageId: food.imageId && mongoose.isValidObjectId(food.imageId) ? food.imageId : undefined,
  });
  return Response.json(entryToDTO(entry.toObject()), { status: 201 });
});
