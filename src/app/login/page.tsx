"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/components/MeProvider";
import { ProfileForm, type ProfileInput } from "@/components/ProfileForm";
import { api } from "@/lib/client";

type Step = "contact" | "code" | "profile";

interface OtpSent {
  channel: "email" | "phone";
  contact: string;
  devCode?: string;
  alreadySent?: boolean;
}

type VerifyResult = { status: "signed-in" } | { status: "new"; signupToken: string; signupCodeRequired: boolean };

export default function LoginPage() {
  const router = useRouter();
  const { me, reloadMe } = useSession();
  const [step, setStep] = useState<Step>("contact");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [code, setCode] = useState("");
  const [signup, setSignup] = useState<{ token: string; codeRequired: boolean } | null>(null);
  const [familyCode, setFamilyCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (me) router.replace("/");
  }, [me, router]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
    setBusy(false);
  }

  const requestCode = () =>
    run(async () => {
      const r = await api<OtpSent>("/api/auth/request-otp", { method: "POST", json: { contact } });
      setSent(r);
      setCode("");
      setStep("code");
    });

  const verify = () =>
    run(async () => {
      const r = await api<VerifyResult>("/api/auth/verify", { method: "POST", json: { contact: sent!.contact, code } });
      if (r.status === "signed-in") {
        await reloadMe();
        router.replace("/");
      } else {
        setSignup({ token: r.signupToken, codeRequired: r.signupCodeRequired });
        setStep("profile");
      }
    });

  async function createProfile(profile: ProfileInput) {
    await api("/api/auth/signup", { method: "POST", json: { signupToken: signup!.token, signupCode: familyCode, profile } });
    await reloadMe();
    router.replace("/");
  }

  return (
    <div style={{ maxWidth: step === "profile" ? 620 : 420, margin: "24px auto" }} className="stack">
      <div style={{ textAlign: "center" }}>
        <div className="brand-mark" style={{ width: 52, height: 52, fontSize: 28, borderRadius: 14, margin: "0 auto 12px" }}>🥗</div>
        <h1>{step === "profile" ? "Create your profile" : "Sign in"}</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          {step === "contact" && "Enter your email or mobile number and we'll send you a one-time code."}
          {step === "code" && sent && <>We sent a 6-digit code to <strong>{sent.contact}</strong>.</>}
          {step === "profile" && "Welcome! Tell us a bit about yourself so we can set your daily targets."}
        </p>
      </div>

      <div className="card stack">
        {error && <div className="alert alert-error">{error}</div>}

        {step === "contact" && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); requestCode(); }}>
            <label className="field">
              Email or mobile number
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com or 98765 43210" autoComplete="username" autoFocus />
            </label>
            <button className="btn btn-primary" disabled={!contact.trim() || busy}>{busy ? "Sending…" : "Send code"}</button>
          </form>
        )}

        {step === "code" && sent && (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); verify(); }}>
            {sent.alreadySent && (
              <div className="alert small">A code was sent less than a minute ago. Use that one, or wait a moment and tap “Resend code”.</div>
            )}
            {sent.devCode && (
              <div className="alert alert-info small">
                <strong>Development mode:</strong> no {sent.channel === "email" ? "email (SMTP)" : "SMS (Twilio)"} provider is configured, so here is your code: <strong style={{ letterSpacing: 2 }}>{sent.devCode}</strong>
              </div>
            )}
            <label className="field">
              6-digit code
              <input
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" autoFocus
                style={{ fontSize: 24, letterSpacing: 8, textAlign: "center" }}
              />
            </label>
            <button className="btn btn-primary" disabled={code.length !== 6 || busy}>{busy ? "Checking…" : "Verify"}</button>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setStep("contact"); setError(""); }}>← Change</button>
              <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={requestCode}>Resend code</button>
            </div>
          </form>
        )}

        {step === "profile" && signup && (
          <>
            {signup.codeRequired && (
              <label className="field">
                Family code
                <input value={familyCode} onChange={(e) => setFamilyCode(e.target.value)} placeholder="Ask whoever set up the app" />
              </label>
            )}
            <ProfileForm submitLabel="Create profile" onSubmit={createProfile} />
          </>
        )}
      </div>
    </div>
  );
}
