import { HttpError, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { lookupBarcode } from "@/lib/openfoodfacts";

type Ctx = { params: Promise<{ code: string }> };

// GET /api/foods/barcode/8901063019... → product from Open Food Facts
export const GET = handler(async (_req: Request, { params }: Ctx) => {
  await requireUser();
  const code = (await params).code;
  if (!/^\d{6,14}$/.test(code)) throw new HttpError(400, "Barcode must be 6–14 digits");
  const food = await lookupBarcode(code);
  if (!food) throw new HttpError(404, "Product not found in Open Food Facts");
  return Response.json(food);
});
