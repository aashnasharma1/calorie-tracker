import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { Entry, User, userToDTO } from "@/lib/models";
import { computeTargets, isDateKey, sumNutrients, type Nutrients } from "@/lib/nutrients";

// GET /api/users?date=YYYY-MM-DD → everyone with that day's totals and targets.
// Profiles are created through sign-up (/api/auth/signup), so there is no POST here.
export const GET = handler(async (req: Request) => {
  const me = await requireUser();
  const date = new URL(req.url).searchParams.get("date");
  const users = (await User.find().sort({ createdAt: 1 }).lean()).map((u) => userToDTO(u, me));

  const totals = new Map<string, Nutrients[]>();
  if (isDateKey(date)) {
    const entries = await Entry.find({ date }, { userId: 1, nutrients: 1 }).lean();
    for (const e of entries) {
      const list = totals.get(String(e.userId)) ?? [];
      list.push(e.nutrients ?? {});
      totals.set(String(e.userId), list);
    }
  }

  return Response.json(
    users.map((u) => {
      const t = sumNutrients(totals.get(u.id) ?? []).values;
      const targets = computeTargets(u).targets;
      return {
        ...u,
        isMe: u.id === me,
        today: { calories: t.calories, protein: t.protein, carbs: t.carbs, fat: t.fat, fiber: t.fiber },
        targets: {
          calories: targets.calories?.value ?? 0,
          protein: targets.protein?.value ?? 0,
          carbs: targets.carbs?.value ?? 0,
          fat: targets.fat?.value ?? 0,
          fiber: targets.fiber?.value ?? 0,
        },
      };
    }),
  );
});
