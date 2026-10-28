import { HttpError, handler, objectId, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { readNutritionLabel } from "@/lib/ai";
import { LabelImage } from "@/lib/models";
import { aiError, requireAi } from "../errors";

// POST { imageId } → nutrition values read from the stored label photo by Claude
export const POST = handler(async (req: Request) => {
  await requireUser();
  requireAi();
  const { imageId } = await readJson<{ imageId?: string }>(req);
  const image = await LabelImage.findById(objectId(String(imageId)));
  if (!image) throw new HttpError(404, "Image not found");

  const mediaType = image.contentType as "image/jpeg" | "image/png" | "image/webp";
  try {
    return Response.json(await readNutritionLabel(Buffer.from(image.data).toString("base64"), mediaType));
  } catch (err) {
    aiError(err);
  }
});
