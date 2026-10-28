"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useMe } from "@/components/MeProvider";
import { SetupNotice } from "@/components/Modal";
import { ApiError, api } from "@/lib/client";
import { ageFromDob, formatHeight, formatWeight, type UserDTO } from "@/lib/nutrients";

/** `readOnly` is true when viewing someone else: their data can be seen but not changed. */
const UserContext = createContext<{ user: UserDTO; reload: () => void; readOnly: boolean } | null>(null);

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used inside UserShell");
  return ctx;
}

/** Loads the person from the URL and shows their header + tabs around each user page. */
export function UserShell({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const { me, reloadMe } = useMe();
  const [user, setUser] = useState<UserDTO | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const reload = useCallback(() => {
    api<UserDTO>(`/api/users/${id}`).then(setUser).catch(setError);
    if (id === me.id) void reloadMe();
  }, [id, me.id, reloadMe]);
  useEffect(reload, [reload]);

  if (error) return error.setup ? <SetupNotice message={error.message} /> : <div className="alert alert-error">{error.message} <Link href="/">← Back</Link></div>;
  if (!user) return <div className="row muted"><span className="spinner" /> Loading…</div>;

  const base = `/users/${user.id}`;
  const readOnly = user.id !== me.id;
  return (
    <UserContext.Provider value={{ user, reload, readOnly }}>
      <div className="row" style={{ gap: 14, marginBottom: 16, flexWrap: "nowrap" }}>
        <Link href="/" className="btn btn-ghost icon-btn" aria-label="Back to family">←</Link>
        <div className="avatar avatar-lg" style={{ background: user.color }}>{user.name[0]?.toUpperCase()}</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h1>{user.name}</h1>
          <div className="muted small">
            {user.gender === "male" ? "Male" : "Female"} · {ageFromDob(user.dob)} years · {formatHeight(user.heightCm, me.heightUnit)} · {formatWeight(user.weightKg, me.weightUnit)}
          </div>
        </div>
        {readOnly && <span className="badge" title="You can view but not change other people's logs">👁 View only</span>}
      </div>
      <nav className="tabs">
        <Link href={base} className={path === base ? "active" : ""}>Food log</Link>
        <Link href={`${base}/history`} className={path.endsWith("/history") ? "active" : ""}>History</Link>
        {!readOnly && <Link href={`${base}/profile`} className={path.endsWith("/profile") ? "active" : ""}>Profile</Link>}
      </nav>
      {children}
    </UserContext.Provider>
  );
}
