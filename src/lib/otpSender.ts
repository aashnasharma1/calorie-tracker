import nodemailer from "nodemailer";
import type { Contact } from "./auth";

// Delivers sign-in codes. Email uses any SMTP server (e.g. Gmail with an app password);
// SMS uses Twilio's REST API. In development with no provider configured, the code is
// returned to the browser instead so the app can be tried without any setup.

export class DeliveryError extends Error {}

function emailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function smsConfigured() {
  return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
}

async function sendEmail(to: string, code: string) {
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: `${code} is your Family Calorie Tracker code`,
    text: `Your sign-in code is ${code}. It expires in 10 minutes.\n\nIf you didn't try to sign in, you can ignore this email.`,
  });
}

async function sendSms(to: string, code: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ To: to, From: process.env.TWILIO_FROM!, Body: `${code} is your Family Calorie Tracker sign-in code. Valid for 10 minutes.` }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new DeliveryError(`SMS could not be sent: ${data.message ?? res.status}`);
  }
}

/** Sends the code. Returns `devCode` only in development when no provider is set up. */
export async function deliverOtp(contact: Contact, code: string): Promise<{ devCode?: string }> {
  const configured = contact.type === "email" ? emailConfigured() : smsConfigured();
  if (!configured) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[dev] Sign-in code for ${contact.value}: ${code}`);
      return { devCode: code };
    }
    throw new DeliveryError(contact.type === "email" ? "Email sign-in isn't set up on this server yet." : "SMS sign-in isn't set up on this server yet. Try your email instead.");
  }
  try {
    if (contact.type === "email") await sendEmail(contact.value, code);
    else await sendSms(contact.value, code);
  } catch (err) {
    if (err instanceof DeliveryError) throw err;
    console.error(err);
    throw new DeliveryError("The code could not be sent. Please try again in a minute.");
  }
  return {};
}
