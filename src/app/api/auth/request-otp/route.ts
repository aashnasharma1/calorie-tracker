import { HttpError, handler, readJson } from "@/lib/api";
import { hashOtp, newOtp, parseContact } from "@/lib/auth";
import { Otp } from "@/lib/models";
import { DeliveryError, deliverOtp } from "@/lib/otpSender";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 45 * 1000;

// POST { contact: "you@example.com" | "98765 43210" } → sends a 6-digit code
export const POST = handler(async (req: Request) => {
  const contact = parseContact((await readJson(req)).contact);

  const existing = await Otp.findOne({ contact: contact.value }).lean();
  if (existing && Date.now() - new Date(existing.updatedAt).getTime() < RESEND_COOLDOWN_MS) {
    // Don't send another yet; the code from a moment ago is still valid.
    return Response.json({ sent: true, alreadySent: true, channel: contact.type, contact: contact.value });
  }

  const code = newOtp();
  await Otp.findOneAndUpdate(
    { contact: contact.value },
    { codeHash: hashOtp(contact.value, code), expiresAt: new Date(Date.now() + CODE_TTL_MS), attempts: 0 },
    { upsert: true },
  );

  try {
    const { devCode } = await deliverOtp(contact, code);
    return Response.json({ sent: true, channel: contact.type, contact: contact.value, devCode });
  } catch (err) {
    await Otp.deleteOne({ contact: contact.value });
    if (err instanceof DeliveryError) throw new HttpError(503, err.message);
    throw err;
  }
});
