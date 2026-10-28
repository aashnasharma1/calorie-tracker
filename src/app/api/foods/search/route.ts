import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { searchBuiltin } from "@/lib/foods";
import { Food, foodToItem } from "@/lib/models";
import { searchOpenFoodFacts } from "@/lib/openfoodfacts";

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET ?q=paneer            → saved foods + built-in foods
// GET ?q=paneer&online=1   → packaged products from Open Food Facts
export const GET = handler(async (req: Request) => {
  const me = await requireUser();
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (!q) return Response.json({ results: [] });

  if (url.searchParams.get("online")) {
    try {
      return Response.json({ results: await searchOpenFoodFacts(q) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "lookup failed";
      return Response.json({ results: [], error: `Online search unavailable: ${message}` });
    }
  }

  const pattern = new RegExp(q.split(/\s+/).map(escapeRegex).join(".*"), "i");
  const saved = await Food.find({ $or: [{ name: pattern }, { brand: pattern }] }).limit(20).lean();
  return Response.json({ results: [...saved.map((f) => foodToItem(f, me)), ...searchBuiltin(q)] });
});
