"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./MeProvider";

export function TopBar() {
  const path = usePathname();
  const { me, signOut } = useSession();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">🥗</span>
          <span className="brand-text">Family Calorie Tracker</span>
        </Link>
        {me && (
          <nav className="nav">
            <Link href="/" className={path === "/" || path.startsWith("/users") ? "active" : ""}>Dashboard</Link>
            <Link href="/foods" className={path.startsWith("/foods") ? "active" : ""}>My foods</Link>
            <button className="btn btn-sm btn-ghost" onClick={signOut} title={`Signed in as ${me.name}`}>
              <span className="avatar avatar-xs" style={{ background: me.color }}>{me.name[0]?.toUpperCase()}</span>
              Sign out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
