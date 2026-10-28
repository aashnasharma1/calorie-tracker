"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMe } from "@/components/MeProvider";
import { api, prettyDate } from "@/lib/client";
import { ageFromDob, formatHeight, formatNumber, formatWeight, toDateKey, type UserDTO } from "@/lib/nutrients";

type Macro = "calories" | "protein" | "carbs" | "fat" | "fiber";
type UserRow = UserDTO & { isMe: boolean; today: Record<Macro, number>; targets: Record<Macro, number> };

const MACROS: { key: Exclude<Macro, "calories">; label: string; color: string }[] = [
  { key: "protein", label: "Protein", color: "var(--protein)" },
  { key: "carbs", label: "Carbs", color: "var(--carbs)" },
  { key: "fat", label: "Fat", color: "var(--fat)" },
  { key: "fiber", label: "Fiber", color: "var(--fiber)" },
];

function MiniRing({ value, target, size = 120 }: { value: number; target: number; size?: number }) {
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  const pct = target ? Math.min(1, value / target) : 0;
  const over = value > target;
  return (
    <div className="ring-wrap" style={{ width: size, height: size, margin: 0 }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
        {pct > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={over ? "var(--danger)" : "var(--accent)"} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        )}
      </svg>
      <div className="ring-center">
        <div>
          <strong style={{ fontSize: "1.5rem" }}>{Math.round(value)}</strong>
          <span className="muted small" style={{ display: "block" }}>/ {target} kcal</span>
        </div>
      </div>
    </div>
  );
}

function CalorieBar({ value, target }: { value: number; target: number }) {
  return (
    <div>
      <div className="row small" style={{ justifyContent: "space-between", marginBottom: 4 }}>
        <span className="muted">Today</span>
        <span><strong>{Math.round(value)}</strong> / {target} kcal</span>
      </div>
      <div className={`bar${value > target ? " over" : ""}`}><span style={{ width: `${target ? Math.min(100, (value / target) * 100) : 0}%` }} /></div>
    </div>
  );
}

export default function DashboardPage() {
  const { me } = useMe();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const today = toDateKey(new Date());

  useEffect(() => {
    api<UserRow[]>(`/api/users?date=${today}`).then(setUsers).catch((e) => setError(e.message));
  }, [today]);

  const mine = users?.find((u) => u.isMe);
  const family = users?.filter((u) => !u.isMe) ?? [];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard can be blocked; the link is shown on screen anyway */
    }
  }

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>{greeting}, {me.name.split(" ")[0]}</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>{prettyDate(today)}</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {!users && !error && <div className="row muted"><span className="spinner" /> Loading…</div>}

      {mine && (
        <section className="stack" style={{ gap: 10 }}>
          <h2 className="section-label">My profile</h2>
          <div className="card my-card">
            <div className="my-card-head">
              <div className="avatar avatar-lg" style={{ background: mine.color }}>{mine.name[0]?.toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h2>{mine.name}</h2>
                <div className="muted small">
                  {mine.gender === "male" ? "Male" : "Female"} · {ageFromDob(mine.dob)} years · {formatHeight(mine.heightCm, me.heightUnit)} · {formatWeight(mine.weightKg, me.weightUnit)}
                </div>
              </div>
              <Link href={`/users/${mine.id}/profile`} className="btn btn-sm">Edit profile</Link>
            </div>
            <div className="my-card-body">
              <MiniRing value={mine.today.calories} target={mine.targets.calories} />
              <div className="macro-list" style={{ flex: 1, minWidth: 200 }}>
                {MACROS.map((m) => {
                  const v = mine.today[m.key];
                  const t = mine.targets[m.key];
                  return (
                    <div key={m.key} className="macro-row">
                      <div className="row">
                        <span className="name small"><span className="dot" style={{ background: m.color }} />{m.label}</span>
                        <span className="small"><strong>{formatNumber(v)}</strong> / {t} g</span>
                      </div>
                      <div className="bar"><span style={{ width: `${t ? Math.min(100, (v / t) * 100) : 0}%`, background: m.color }} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="row">
              <Link href={`/users/${mine.id}`} className="btn btn-primary">🍽️ Log today&apos;s food</Link>
              <Link href={`/users/${mine.id}/history`} className="btn">📈 History</Link>
            </div>
          </div>
        </section>
      )}

      {users && (
        <section className="stack" style={{ gap: 10 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 className="section-label">Family</h2>
            <span className="muted small">View only</span>
          </div>
          <div className="user-grid">
            {family.map((u) => (
              <Link key={u.id} href={`/users/${u.id}`} className="card user-card">
                <div className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
                  <div className="avatar" style={{ background: u.color }}>{u.name[0]?.toUpperCase()}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.name}</h3>
                    <div className="muted small">{u.gender === "male" ? "Male" : "Female"} · {ageFromDob(u.dob)} y · {formatWeight(u.weightKg, me.weightUnit)}</div>
                  </div>
                  <span className="badge">👁 View</span>
                </div>
                <CalorieBar value={u.today.calories} target={u.targets.calories} />
              </Link>
            ))}
            <div className="card add-card stack" style={{ cursor: "default", gap: 8, padding: 18, textAlign: "center" }}>
              <div>👨‍👩‍👧 Invite family</div>
              <div className="small muted" style={{ fontWeight: 400 }}>
                Share this app&apos;s link. Each person signs in with their own email or phone and creates their profile.
              </div>
              <button className="btn btn-sm" onClick={copyLink}>{copied ? "Copied!" : "Copy link"}</button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
