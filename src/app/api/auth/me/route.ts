import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { User, userToDTO } from "@/lib/models";

// GET → the signed-in person's own profile (401 when signed out)
export const GET = handler(async () => {
  const me = await requireUser();
  const user = await User.findById(me).lean();
  return Response.json(userToDTO(user!, me));
});
