import { HttpError, handler, objectId } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { LabelImage } from "@/lib/models";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, { params }: Ctx) => {
  await requireUser();
  // Not .lean(): a hydrated document gives a Node Buffer rather than a BSON Binary.
  const image = await LabelImage.findById(objectId((await params).id));
  if (!image) throw new HttpError(404, "Image not found");
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.contentType, "Cache-Control": "private, max-age=31536000, immutable" },
  });
});
