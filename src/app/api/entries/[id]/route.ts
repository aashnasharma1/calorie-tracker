import { HttpError, handler, objectId, readJson } from "@/lib/api";
import { requireSelf, requireUser } from "@/lib/auth";
import { Entry, entryToDTO } from "@/lib/models";
import { computePortion } from "../validate";

type Ctx = { params: Promise<{ id: string }> };

// PUT { amount, unitLabel } → change the portion
export const PUT = handler(async (req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const id = objectId((await params).id);
  const entry = await Entry.findById(id);
  if (!entry) throw new HttpError(404, "Entry not found");
  requireSelf(me, entry.userId);
  const body = await readJson<{ amount?: number; unitLabel?: string }>(req);

  if (body.amount !== undefined) {
    const portion = computePortion(entry.per100, entry.units, body.amount, body.unitLabel ?? entry.unitLabel, entry.basis as "g" | "ml");
    entry.amount = portion.amount;
    entry.unitLabel = portion.unitLabel;
    entry.grams = portion.grams;
    entry.nutrients = portion.nutrients;
  }
  await entry.save();
  return Response.json(entryToDTO(entry.toObject()));
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const entry = await Entry.findById(objectId((await params).id));
  if (!entry) throw new HttpError(404, "Entry not found");
  requireSelf(me, entry.userId);
  await entry.deleteOne();
  return Response.json({ ok: true });
});
