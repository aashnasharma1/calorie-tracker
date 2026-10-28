import { HttpError, handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { LabelImage } from "@/lib/models";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

// POST multipart/form-data { file } → { id } (label photos are stored in MongoDB)
export const POST = handler(async (req: Request) => {
  await requireUser();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "file is required");
  if (!TYPES.includes(file.type)) throw new HttpError(400, "Only JPEG, PNG or WebP images are supported");
  if (file.size > MAX_BYTES) throw new HttpError(400, "Image must be under 5 MB");

  const image = await LabelImage.create({ data: Buffer.from(await file.arrayBuffer()), contentType: file.type });
  return Response.json({ id: String(image._id) }, { status: 201 });
});
