import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { HttpError } from "./api";
import { User } from "./models";

// Passwordless sign-in: a one-time code is sent to the person's email or phone, and on success
// they get an HMAC-signed session cookie. No session table is needed; signing out clears the cookie.

export const SESSION_COOKIE = "ct_session";
const SESSION_DAYS = 30;
const DEV_SECRET = "dev-only-insecure-secret-change-me";

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (32+ random characters) in production.");
  return DEV_SECRET;
}

function b64url(buf: Buffer | string) {
  return Buffer.from(buf).toString("base64url");
}

/** Signs a small JSON payload with an expiry: "<payload>.<signature>". */
export function signToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const sig = b64url(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyToken<T extends Record<string, unknown>>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret()).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
    return data.exp > Date.now() / 1000 ? data : null;
  } catch {
    return null;
  }
}

export async function startSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, signToken({ uid: userId, kind: "session" }, SESSION_DAYS * 86400), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user's id, or null. */
export async function currentUserId(): Promise<string | null> {
  const data = verifyToken<{ uid: string; kind: string }>((await cookies()).get(SESSION_COOKIE)?.value);
  if (data?.kind !== "session") return null;
  return (await User.exists({ _id: data.uid })) ? data.uid : null;
}

/** Throws 401 unless signed in; returns the user id. Call after connectDB (the `handler` wrapper does). */
export async function requireUser(): Promise<string> {
  const id = await currentUserId();
  if (!id) throw new HttpError(401, "Please sign in");
  return id;
}

export function requireSelf(me: string, ownerId: unknown) {
  if (String(ownerId) !== me) throw new HttpError(403, "You can only change your own profile and food log");
}

// ---- Contacts & one-time codes ----

export type Contact = { type: "email"; value: string } | { type: "phone"; value: string };

/** Accepts an email or a mobile number; phone numbers are normalised to E.164 (+<country><number>). */
export function parseContact(input: unknown): Contact {
  const raw = String(input ?? "").trim();
  if (raw.includes("@")) {
    const email = raw.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new HttpError(400, "Enter a valid email address");
    return { type: "email", value: email };
  }
  let digits = raw.replace(/[\s\-().]/g, "");
  if (!/^\+?\d{8,15}$/.test(digits)) throw new HttpError(400, "Enter a valid email address or mobile number");
  if (!digits.startsWith("+")) {
    const cc = (process.env.DEFAULT_COUNTRY_CODE || "91").replace(/\D/g, "");
    digits = digits.length === 10 ? `+${cc}${digits}` : `+${digits.replace(/^0+/, "")}`;
  }
  return { type: "phone", value: digits };
}

export function newOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(contact: string, code: string): string {
  return createHash("sha256").update(`${secret()}:${contact}:${code}`).digest("hex");
}

export function contactQuery(c: Contact) {
  return c.type === "email" ? { email: c.value } : { phone: c.value };
}
