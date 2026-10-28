import { HttpError, handler, readJson } from "@/lib/api";
import { startSession, verifyToken } from "@/lib/auth";
import { User, userToDTO } from "@/lib/models";
import { userInput } from "../../users/validate";

// POST { signupToken, signupCode?, profile } → creates the person's profile and signs them in
export const POST = handler(async (req: Request) => {
  const body = await readJson<{ signupToken?: string; signupCode?: string; profile?: Record<string, unknown> }>(req);
  const token = verifyToken<{ kind: string; type: "email" | "phone"; contact: string }>(body.signupToken);
  if (token?.kind !== "signup") throw new HttpError(401, "Your verification expired. Please sign in again.");

  const required = process.env.SIGNUP_CODE;
  if (required && String(body.signupCode ?? "").trim() !== required) throw new HttpError(403, "The family code is not right.");

  const contactField = token.type === "email" ? { email: token.contact } : { phone: token.contact };
  if (await User.exists(contactField)) throw new HttpError(409, "A profile already exists for this contact. Please sign in.");

  const user = await User.create({ ...userInput(body.profile ?? {}), ...contactField });
  await startSession(String(user._id));
  return Response.json(userToDTO(user.toObject(), String(user._id)), { status: 201 });
});
