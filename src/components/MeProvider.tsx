"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { SetupNotice } from "@/components/Modal";
import { TopBar } from "@/components/TopBar";
import { ApiError, api } from "@/lib/client";
import type { UserDTO } from "@/lib/nutrients";

interface MeContextValue {
  me: UserDTO | null;
  reloadMe: () => Promise<UserDTO | null>;
  signOut: () => Promise<void>;
}

const MeContext = createContext<MeContextValue | null>(null);

/** Session helpers; `me` is null while signed out (e.g. on /login). */
export function useSession(): MeContextValue {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error("useSession must be used inside MeProvider");
  return ctx;
}

/** The signed-in person. Pages other than /login only render once this is known. */
export function useMe(): MeContextValue & { me: UserDTO } {
  const ctx = useSession();
  if (!ctx.me) throw new Error("useMe used while signed out");
  return ctx as MeContextValue & { me: UserDTO };
}

const PUBLIC_PATHS = ["/login"];

async function fetchMe(): Promise<{ user: UserDTO | null; error: ApiError | null }> {
  try {
    return { user: await api<UserDTO>("/api/auth/me"), error: null };
  } catch (e) {
    return { user: null, error: e instanceof ApiError && e.status !== 401 ? e : null };
  }
}

/** Loads the signed-in person, redirects to /login when signed out, and renders the top bar. */
export function MeProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_PATHS.includes(path);
  const [me, setMe] = useState<UserDTO | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [checked, setChecked] = useState(false);

  const apply = useCallback(({ user, error }: Awaited<ReturnType<typeof fetchMe>>) => {
    setMe(user);
    setError(error);
    setChecked(true);
    return user;
  }, []);

  const reloadMe = useCallback(async () => apply(await fetchMe()), [apply]);

  useEffect(() => {
    let alive = true;
    fetchMe().then((r) => alive && apply(r));
    return () => {
      alive = false;
    };
  }, [apply]);

  useEffect(() => {
    if (checked && !me && !error && !isPublic) router.replace("/login");
  }, [checked, me, error, isPublic, router]);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setMe(null);
    router.replace("/login");
  }, [router]);

  let body: ReactNode = children;
  if (!isPublic) {
    if (error) body = error.setup ? <SetupNotice message={error.message} /> : <div className="alert alert-error">{error.message}</div>;
    else if (!me) body = <div className="row muted"><span className="spinner" /> Loading…</div>;
  }

  return (
    <MeContext.Provider value={{ me, reloadMe, signOut }}>
      <TopBar />
      <main className="container">{body}</main>
    </MeContext.Provider>
  );
}
