import { HttpError, handler, objectId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Food } from "@/lib/models";

type Ctx = { params: Promise<{ id: string }> };

// DELETE a saved food (only by the person who added it). Past log entries keep their own
// snapshot (and label photo), so history is unaffected.
export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const food = await Food.findById(objectId((await params).id));
  if (!food) throw new HttpError(404, "Food not found");
  if (food.createdBy && String(food.createdBy) !== me) throw new HttpError(403, "Only the person who added this food can delete it");
  await food.deleteOne();
  return Response.json({ ok: true });
});
