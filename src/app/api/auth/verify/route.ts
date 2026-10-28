import { timingSafeEqual } from "node:crypto";
import { HttpError, handler, readJson } from "@/lib/api";
import { contactQuery, hashOtp, parseContact, signToken, startSession } from "@/lib/auth";
import { Otp, User } from "@/lib/models";

const MAX_ATTEMPTS = 5;

// POST { contact, code } → signs in an existing person, or returns a signupToken for a new one
export const POST = handler(async (req: Request) => {
  const body = await readJson(req);
  const contact = parseContact(body.contact);
  const code = String(body.code ?? "").replace(/\D/g, "");

  const otp = await Otp.findOne({ contact: contact.value });
  if (!otp || otp.expiresAt.getTime() < Date.now()) throw new HttpError(400, "This code has expired. Please request a new one.");
  if (otp.attempts >= MAX_ATTEMPTS) {
    await otp.deleteOne();
    throw new HttpError(429, "Too many wrong attempts. Please request a new code.");
  }

  const expected = Buffer.from(otp.codeHash, "hex");
  const given = Buffer.from(hashOtp(contact.value, code), "hex");
  if (code.length !== 6 || !timingSafeEqual(expected, given)) {
    otp.attempts += 1;
    await otp.save();
    const left = MAX_ATTEMPTS - otp.attempts;
    throw new HttpError(400, left > 0 ? `That code is not right. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong attempts. Please request a new code.");
  }
  await otp.deleteOne();

  const user = await User.findOne(contactQuery(contact)).lean();
  if (user) {
    await startSession(String(user._id));
    return Response.json({ status: "signed-in" });
  }
  // New person: prove the contact was verified for the next 30 minutes while they fill in their profile.
  return Response.json({
    status: "new",
    signupToken: signToken({ kind: "signup", type: contact.type, contact: contact.value }, 30 * 60),
    signupCodeRequired: !!process.env.SIGNUP_CODE,
  });
});
