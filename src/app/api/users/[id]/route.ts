import { HttpError, handler, objectId, readJson } from "@/lib/api";
import { endSession, requireSelf, requireUser } from "@/lib/auth";
import { Entry, User, userToDTO } from "@/lib/models";
import { userInput } from "../validate";

type Ctx = { params: Promise<{ id: string }> };

// Anyone signed in can view a profile; only its owner can change or delete it.
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const user = await User.findById(objectId((await params).id)).lean();
  if (!user) throw new HttpError(404, "User not found");
  return Response.json(userToDTO(user, me));
});

export const PUT = handler(async (req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const id = objectId((await params).id);
  requireSelf(me, id);
  const existing = await User.findById(id).lean();
  if (!existing) throw new HttpError(404, "User not found");
  const body = await readJson(req);
  const user = await User.findByIdAndUpdate(id, userInput({ color: existing.color, ...body }), { new: true, runValidators: true }).lean();
  return Response.json(userToDTO(user!, me));
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const id = objectId((await params).id);
  requireSelf(me, id);
  await Entry.deleteMany({ userId: id });
  await User.findByIdAndDelete(id);
  await endSession();
  return Response.json({ ok: true });
});
