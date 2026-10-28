"use client";

import { useEffect, useState } from "react";
import { SourceBadge } from "@/components/PortionPicker";
import { ApiError, api } from "@/lib/client";
import { formatNumber, type FoodItem } from "@/lib/nutrients";

export default function FoodsPage() {
  const [foods, setFoods] = useState<FoodItem[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    api<FoodItem[]>("/api/foods").then(setFoods).catch(setError);
  }, []);

  async function remove(f: FoodItem) {
    if (!confirm(`Remove "${f.name}" from My foods? Food already logged is not affected.`)) return;
    await api(`/api/foods/${f.id.slice(2)}`, { method: "DELETE" });
    setFoods((list) => list?.filter((x) => x.id !== f.id) ?? null);
  }

  const shown = (foods ?? []).filter((f) => `${f.name} ${f.brand ?? ""}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My foods</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>Products saved from scanned labels or entered manually. Shared by the whole family; only the person who added a food can delete it.</p>
        </div>
        <input placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ maxWidth: 240 }} />
      </div>
      {error && <div className="alert alert-error">{error.message}</div>}
      {!foods && !error && <div className="row muted"><span className="spinner" /> Loading…</div>}
      {foods && foods.length === 0 && (
        <div className="card muted">No saved foods yet. When adding food, use <strong>Scan label</strong> or <strong>Manual</strong> to add packaged products here.</div>
      )}
      {shown.length > 0 && (
        <div className="card" style={{ padding: "6px 18px" }}>
          {shown.map((f) => (
            <div key={f.id} className="entry">
              {f.imageId ? <img src={`/api/images/${f.imageId}`} alt="" className="entry-thumb" /> : <div className="entry-thumb" />}
              <div className="entry-main">
                <div className="entry-name">{f.name}{f.brand && <span className="muted"> · {f.brand}</span>}</div>
                <div className="entry-macros">
                  per 100 {f.basis}: {formatNumber(f.per100.calories ?? 0)} kcal · P {formatNumber(f.per100.protein ?? 0)} · C {formatNumber(f.per100.carbs ?? 0)} · F {formatNumber(f.per100.fat ?? 0)}
                  {f.units.length > 0 && <> · {f.units.map((u) => u.label).join(", ")}</>}
                </div>
              </div>
              <SourceBadge source={f.source} />
              {f.mine && <button className="btn btn-ghost icon-btn btn-danger" onClick={() => remove(f)} aria-label="Delete">🗑</button>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
