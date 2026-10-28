"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { NUTRIENTS, cleanNutrients, type FoodItem, type FoodUnit, type NutrientKey, type Nutrients } from "@/lib/nutrients";

export interface FoodDraft {
  name: string;
  brand: string;
  basis: "g" | "ml";
  valuesPer: "100" | "serving";
  servingSize: number | null;
  packSize: number | null;
  values: Nutrients;
}

export const EMPTY_DRAFT: FoodDraft = { name: "", brand: "", basis: "g", valuesPer: "100", servingSize: null, packSize: null, values: {} };

const MAIN: NutrientKey[] = ["calories", "protein", "carbs", "sugar", "fiber", "fat", "satFat", "transFat", "sodium"];
const EXTRA = NUTRIENTS.map((n) => n.key).filter((k) => !MAIN.includes(k));

/**
 * Form for a nutrition label (scanned or typed). Values can be entered exactly as printed —
 * per 100 g/ml or per serving — and are normalised to per-100 before saving to "My foods".
 */
export function FoodEditor({ initial, imageId, source, notes, onSaved, onCancel }: {
  initial: FoodDraft;
  imageId?: string;
  source: "label" | "custom";
  notes?: string | null;
  onSaved: (food: FoodItem) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<FoodDraft>(initial);
  const [showExtra, setShowExtra] = useState(EXTRA.some((k) => initial.values[k] !== undefined));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = <K extends keyof FoodDraft>(key: K, value: FoodDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setValue = (key: NutrientKey, raw: string) =>
    setDraft((d) => {
      const values = { ...d.values };
      if (raw === "") delete values[key];
      else values[key] = Number(raw);
      return { ...d, values };
    });

  const u = draft.basis;
  const needsServing = draft.valuesPer === "serving" && !(draft.servingSize && draft.servingSize > 0);
  const canSave = draft.name.trim() && draft.values.calories !== undefined && !needsServing;

  async function save() {
    setSaving(true);
    setError("");
    try {
      const factor = draft.valuesPer === "100" ? 1 : 100 / draft.servingSize!;
      const values = cleanNutrients(draft.values);
      const per100: Nutrients = {};
      for (const [k, v] of Object.entries(values) as [NutrientKey, number][]) per100[k] = Math.round(v * factor * 10) / 10;

      const units: FoodUnit[] = [];
      if (draft.servingSize && draft.servingSize > 0) units.push({ label: `1 serving (${draft.servingSize} ${u})`, grams: draft.servingSize });
      if (draft.packSize && draft.packSize > 0) units.push({ label: `whole pack (${draft.packSize} ${u})`, grams: draft.packSize });

      const food = await api<FoodItem>("/api/foods", {
        method: "POST",
        json: { name: draft.name, brand: draft.brand, basis: draft.basis, per100, units, imageId, source },
      });
      onSaved(food);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setSaving(false);
    }
  }

  const field = (key: NutrientKey) => {
    const n = NUTRIENTS.find((x) => x.key === key)!;
    return (
      <label key={key} className="field">
        {n.label} ({n.unit})
        <input type="number" min={0} step="any" inputMode="decimal" value={draft.values[key] ?? ""} onChange={(e) => setValue(key, e.target.value)} placeholder="–" />
      </label>
    );
  };

  return (
    <div className="stack">
      {error && <div className="alert alert-error">{error}</div>}
      {notes && <div className="alert small">⚠️ {notes}</div>}
      <div className="grid-2">
        <label className="field">
          Product name
          <input value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Multigrain biscuits" />
        </label>
        <label className="field">
          Brand (optional)
          <input value={draft.brand} onChange={(e) => set("brand", e.target.value)} />
        </label>
      </div>

      <div className="row">
        <span className="small muted" style={{ fontWeight: 600 }}>Values on label are</span>
        <div className="segmented">
          <button type="button" className={draft.valuesPer === "100" ? "on" : ""} onClick={() => set("valuesPer", "100")}>per 100 {u}</button>
          <button type="button" className={draft.valuesPer === "serving" ? "on" : ""} onClick={() => set("valuesPer", "serving")}>per serving</button>
        </div>
        <div className="segmented">
          <button type="button" className={u === "g" ? "on" : ""} onClick={() => set("basis", "g")}>g</button>
          <button type="button" className={u === "ml" ? "on" : ""} onClick={() => set("basis", "ml")}>ml</button>
        </div>
      </div>

      <div className="grid-2">
        <label className="field">
          Serving size ({u}) {draft.valuesPer === "serving" && <span style={{ color: "var(--danger)" }}>*</span>}
          <input type="number" min={0} step="any" inputMode="decimal" value={draft.servingSize ?? ""} onChange={(e) => set("servingSize", e.target.value ? Number(e.target.value) : null)} placeholder="e.g. 30" />
        </label>
        <label className="field">
          Pack size ({u}, optional)
          <input type="number" min={0} step="any" inputMode="decimal" value={draft.packSize ?? ""} onChange={(e) => set("packSize", e.target.value ? Number(e.target.value) : null)} placeholder="e.g. 200" />
        </label>
      </div>

      <div className="nutri-grid">{MAIN.map(field)}</div>
      <button type="button" className="btn btn-sm btn-ghost" style={{ alignSelf: "flex-start" }} onClick={() => setShowExtra((s) => !s)}>
        {showExtra ? "▾ Hide" : "▸ Show"} vitamins &amp; minerals
      </button>
      {showExtra && <div className="nutri-grid">{EXTRA.map(field)}</div>}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Back</button>}
        <button type="button" className="btn btn-primary" disabled={!canSave || saving} onClick={save}>
          {saving ? "Saving…" : "Save & choose amount →"}
        </button>
      </div>
      {needsServing && <div className="muted small" style={{ textAlign: "right" }}>Enter the serving size so values can be converted.</div>}
    </div>
  );
}
