import { HttpError, handler, objectId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Entry } from "@/lib/models";
import { NUTRIENT_KEYS, isDateKey, shiftDateKey, sumNutrients, type Nutrients } from "@/lib/nutrients";

type Ctx = { params: Promise<{ id: string }> };

// GET ?end=YYYY-MM-DD&days=14 → daily totals for each day in the range (oldest first)
export const GET = handler(async (req: Request, { params }: Ctx) => {
  await requireUser();
  const userId = objectId((await params).id);
  const url = new URL(req.url);
  const end = url.searchParams.get("end");
  if (!isDateKey(end)) throw new HttpError(400, "end=YYYY-MM-DD is required");
  const days = Math.min(90, Math.max(1, Number(url.searchParams.get("days")) || 14));
  const start = shiftDateKey(end, -(days - 1));

  const entries = await Entry.find({ userId, date: { $gte: start, $lte: end } }, { date: 1, nutrients: 1 }).lean();
  const byDate = new Map<string, Nutrients[]>();
  for (const e of entries) {
    const list = byDate.get(e.date) ?? [];
    list.push(e.nutrients ?? {});
    byDate.set(e.date, list);
  }

  const result = [];
  for (let i = 0; i < days; i++) {
    const date = shiftDateKey(start, i);
    const list = byDate.get(date) ?? [];
    const totals = sumNutrients(list).values;
    result.push({ date, entries: list.length, totals: Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, totals[k]])) });
  }
  return Response.json(result);
});
