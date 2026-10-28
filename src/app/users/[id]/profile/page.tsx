"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMe } from "@/components/MeProvider";
import { ProfileForm, type ProfileInput } from "@/components/ProfileForm";
import { useUser } from "@/components/UserShell";
import { api } from "@/lib/client";

export default function ProfilePage() {
  const { user, reload, readOnly } = useUser();
  const { reloadMe } = useMe();
  const router = useRouter();
  const [saved, setSaved] = useState(false);

  async function save(p: ProfileInput) {
    await api(`/api/users/${user.id}`, { method: "PUT", json: p });
    reload();
    setSaved(true);
  }

  async function remove() {
    if (!confirm("Delete your profile and all of your food logs? This cannot be undone.")) return;
    await api(`/api/users/${user.id}`, { method: "DELETE" });
    await reloadMe(); // the server cleared the session cookie
    router.replace("/login");
  }

  if (readOnly) return <div className="alert">You can only edit your own profile.</div>;

  return (
    <div className="stack" style={{ maxWidth: 620 }}>
      <div className="card">
        <div className="card-title"><h2>Profile</h2></div>
        {saved && <div className="alert alert-info" style={{ marginBottom: 12 }}>Saved. Daily targets have been updated.</div>}
        <p className="muted small" style={{ marginTop: 0 }}>Signs in with <strong>{user.email ?? user.phone}</strong></p>
        <ProfileForm key={user.id} initial={user} submitLabel="Save changes" onSubmit={save} />
      </div>
      <div className="card">
        <div className="card-title"><h2>Danger zone</h2></div>
        <p className="muted small" style={{ marginTop: 0 }}>Removes your profile and all the food you have logged, and signs you out.</p>
        <button className="btn btn-danger" onClick={remove}>Delete my profile</button>
      </div>
    </div>
  );
}
