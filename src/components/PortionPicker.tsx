"use client";

import { useState } from "react";
import { formatNumber, scaleNutrients, type FoodItem } from "@/lib/nutrients";

const SOURCE_LABEL: Record<FoodItem["source"], string> = {
  builtin: "Food database",
  custom: "My food",
  label: "Scanned label",
  openfoodfacts: "Open Food Facts",
  ai: "AI estimate",
};

export function SourceBadge({ source }: { source: FoodItem["source"] }) {
  return <span className="badge">{SOURCE_LABEL[source]}</span>;
}

/** Choose how much was eaten (in g/ml or the food's own units) with a live nutrition preview. */
export function PortionPicker({ food, initialAmount, initialUnit, note, submitLabel, onSubmit, onBack }: {
  food: FoodItem;
  initialAmount?: number;
  initialUnit?: string;
  note?: string;
  submitLabel?: string;
  onSubmit: (p: { amount: number; unitLabel: string }) => Promise<void>;
  onBack?: () => void;
}) {
  const defaultUnit = food.units[0]?.label ?? food.basis;
  const [unitLabel, setUnitLabel] = useState(initialUnit ?? defaultUnit);
  const [amount, setAmount] = useState(String(initialAmount ?? (unitLabel === food.basis ? 100 : 1)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const qty = Number(amount);
  const unit = food.units.find((u) => u.label === unitLabel);
  const grams = unit ? qty * unit.grams : qty;
  const n = scaleNutrients(food.per100, grams > 0 ? grams : 0);
  const valid = qty > 0;

  function changeUnit(label: string) {
    setUnitLabel(label);
    setAmount(label === food.basis ? String(Math.round(grams) || 100) : "1");
  }

  async function submit() {
    setSaving(true);
    setError("");
    try {
      await onSubmit({ amount: qty, unitLabel });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setSaving(false);
    }
  }

  const chip = (label: string, v: number | undefined, unitText: string) =>
    v !== undefined && <span className="chip">{label} <strong>{formatNumber(v)}</strong> {unitText}</span>;

  return (
    <div className="stack">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", gap: 12 }}>
        {food.imageId && <img src={`/api/images/${food.imageId}`} alt="" className="entry-thumb" style={{ width: 56, height: 56 }} />}
        <div style={{ minWidth: 0 }}>
          <h3>{food.name}</h3>
          <div className="row small muted">
            {food.brand && <span>{food.brand}</span>}
            <SourceBadge source={food.source} />
            <span>{formatNumber(food.per100.calories ?? 0)} kcal / 100 {food.basis}</span>
          </div>
        </div>
      </div>
      {note && <div className="alert small">{note}</div>}

      <div className="grid-2">
        <label className="field">
          Amount eaten
          <input type="number" min={0} step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </label>
        <label className="field">
          Unit
          <select value={unitLabel} onChange={(e) => changeUnit(e.target.value)}>
            <option value={food.basis}>{food.basis === "ml" ? "ml" : "grams"}</option>
            {food.units.map((u) => (
              <option key={u.label} value={u.label}>{u.label} = {u.grams} {food.basis}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="preview-box stack" style={{ gap: 8 }}>
        <div className="row" style={{ alignItems: "baseline" }}>
          <span className="preview-kcal">{formatNumber(n.calories ?? 0)}</span>
          <span className="muted">kcal</span>
          <span className="spacer" />
          <span className="muted small">{formatNumber(grams > 0 ? grams : 0)} {food.basis} total</span>
        </div>
        <div className="chips">
          {chip("Protein", n.protein, "g")}
          {chip("Carbs", n.carbs, "g")}
          {chip("Fat", n.fat, "g")}
          {chip("Fiber", n.fiber, "g")}
          {chip("Sugar", n.sugar, "g")}
          {chip("Sodium", n.sodium, "mg")}
        </div>
      </div>

      <div className="row" style={{ justifyContent: "flex-end" }}>
        {onBack && <button className="btn" onClick={onBack}>Back</button>}
        <button className="btn btn-primary" disabled={!valid || saving} onClick={submit}>
          {saving ? "Saving…" : submitLabel ?? "Add food"}
        </button>
      </div>
    </div>
  );
}
