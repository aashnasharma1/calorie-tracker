"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { AddFoodModal, entryToFood } from "@/components/AddFoodModal";
import { Modal } from "@/components/Modal";
import { NutritionSummary } from "@/components/NutritionSummary";
import { PortionPicker } from "@/components/PortionPicker";
import { useUser } from "@/components/UserShell";
import { api, prettyDate } from "@/lib/client";
import { computeTargets, formatNumber, isDateKey, shiftDateKey, sumNutrients, toDateKey, type EntryDTO } from "@/lib/nutrients";

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function DayLog() {
  const { user, readOnly } = useUser();
  const router = useRouter();
  const params = useSearchParams();
  const today = toDateKey(new Date());
  const qDate = params.get("date");
  const date = isDateKey(qDate) ? qDate : today;

  const [entries, setEntries] = useState<EntryDTO[] | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<EntryDTO | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const load = useCallback(() => {
    api<EntryDTO[]>(`/api/users/${user.id}/entries?date=${date}`)
      .then((e) => { setEntries(e); setError(""); })
      .catch((e) => setError(e.message));
  }, [user.id, date]);
  useEffect(load, [load]);

  const goTo = (d: string) => router.replace(d === today ? `/users/${user.id}` : `/users/${user.id}?date=${d}`, { scroll: false });

  const { targets, approximate } = useMemo(() => computeTargets(user), [user]);
  const totals = useMemo(() => sumNutrients((entries ?? []).map((e) => e.nutrients)), [entries]);

  async function remove(e: EntryDTO) {
    if (!confirm(`Remove ${e.name}?`)) return;
    await api(`/api/entries/${e.id}`, { method: "DELETE" });
    load();
  }

  async function saveEdit(p: { amount: number; unitLabel: string }) {
    await api(`/api/entries/${editing!.id}`, { method: "PUT", json: p });
    setEditing(null);
    load();
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="date-nav">
          <button className="btn icon-btn" onClick={() => goTo(shiftDateKey(date, -1))} aria-label="Previous day">‹</button>
          <input type="date" value={date} max={today} onChange={(e) => isDateKey(e.target.value) && goTo(e.target.value)} />
          <button className="btn icon-btn" onClick={() => goTo(shiftDateKey(date, 1))} disabled={date >= today} aria-label="Next day">›</button>
          {date !== today && <button className="btn btn-sm" onClick={() => goTo(today)}>Today</button>}
        </div>
        <span className="muted">{date === today ? "Today · " : ""}{prettyDate(date)}</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <NutritionSummary totals={totals} targets={targets} approximate={approximate}>
        <div className="card">
          <div className="log-head" style={{ marginBottom: entries?.length ? 6 : 0 }}>
            <h3>Food eaten</h3>
            <span className="log-kcal">{Math.round(totals.values.calories)} kcal</span>
            {!readOnly && <button className="btn btn-primary" onClick={() => setAdding(true)}>+ Add food</button>}
          </div>
          {entries === null ? (
            <div className="empty"><span className="spinner" /></div>
          ) : entries.length === 0 ? (
            <div className="empty">{readOnly ? "Nothing logged on this day." : "Nothing logged yet. Tap “Add food” for anything you eat or drink."}</div>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="entry">
                <span className="entry-time">{formatTime(e.createdAt)}</span>
                {e.imageId ? (
                  <img src={`/api/images/${e.imageId}`} alt="Label" className="entry-thumb" onClick={() => setPhoto(e.imageId!)} />
                ) : null}
                <div className="entry-main">
                  <div className="entry-name">{e.name}{e.brand && <span className="muted"> · {e.brand}</span>}</div>
                  <div className="entry-macros">
                    {e.unitLabel === "g" || e.unitLabel === "ml"
                      ? `${formatNumber(e.amount)} ${e.unitLabel}`
                      : `${formatNumber(e.amount)} × ${e.unitLabel} = ${formatNumber(e.grams)} ${e.basis}`} · P {formatNumber(e.nutrients.protein ?? 0)} · C {formatNumber(e.nutrients.carbs ?? 0)} · F {formatNumber(e.nutrients.fat ?? 0)}
                  </div>
                </div>
                <span className="entry-kcal">{Math.round(e.nutrients.calories ?? 0)}</span>
                {!readOnly && (
                  <>
                    <button className="btn btn-ghost icon-btn" onClick={() => setEditing(e)} aria-label="Edit">✎</button>
                    <button className="btn btn-ghost icon-btn btn-danger" onClick={() => remove(e)} aria-label="Remove">🗑</button>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </NutritionSummary>

      {adding && !readOnly && <AddFoodModal userId={user.id} date={date} onClose={() => setAdding(false)} onAdded={load} />}

      {editing && (
        <Modal title="Edit portion" onClose={() => setEditing(null)}>
          <PortionPicker food={entryToFood(editing)} initialAmount={editing.amount} initialUnit={editing.unitLabel} submitLabel="Save" onSubmit={saveEdit} />
        </Modal>
      )}

      {photo && (
        <Modal title="Label photo" onClose={() => setPhoto(null)}>
          <div className="lightbox"><img src={`/api/images/${photo}`} alt="Nutrition label" /></div>
        </Modal>
      )}
    </div>
  );
}

export default function UserDayPage() {
  return (
    <Suspense fallback={<div className="row muted"><span className="spinner" /> Loading…</div>}>
      <DayLog />
    </Suspense>
  );
}
