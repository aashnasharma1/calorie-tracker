import { HttpError, handler, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { estimateFood } from "@/lib/ai";
import { aiError, requireAi } from "../errors";

// POST { description: "2 aloo parathas with a katori of curd" } → estimated nutrition
export const POST = handler(async (req: Request) => {
  await requireUser();
  requireAi();
  const { description } = await readJson<{ description?: string }>(req);
  const text = String(description ?? "").trim();
  if (!text) throw new HttpError(400, "Describe what was eaten");
  if (text.length > 500) throw new HttpError(400, "Please keep the description under 500 characters");
  try {
    return Response.json(await estimateFood(text));
  } catch (err) {
    aiError(err);
  }
});
