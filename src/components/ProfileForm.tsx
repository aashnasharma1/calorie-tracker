"use client";

import { useState } from "react";
import {
  ACTIVITY_LEVELS, CM_PER_INCH, GOALS, KG_PER_LB, ageFromDob, cmToFeetInches, computeTargets, formatHeight, formatWeight,
  type ActivityLevel, type Goal, type HeightUnit, type UserDTO, type WeightUnit,
} from "@/lib/nutrients";

export type ProfileInput = Pick<UserDTO, "name" | "gender" | "dob" | "heightCm" | "weightKg" | "heightUnit" | "weightUnit" | "activity" | "goal" | "calorieOverride">;

const EMPTY: ProfileInput = { name: "", gender: "male", dob: "", heightCm: 0, weightKg: 0, heightUnit: "cm", weightUnit: "kg", activity: "light", goal: "maintain", calorieOverride: null };

const MIN_CM = 30, MAX_CM = 260, MIN_KG = 2, MAX_KG = 400;

const trim = (n: number, digits: number) => String(Math.round(n * 10 ** digits) / 10 ** digits);

/** What the height boxes show for a stored height in the chosen unit. */
function heightFields(cm: number, unit: HeightUnit) {
  if (!cm) return { main: "", inch: "" };
  if (unit === "m") return { main: trim(cm / 100, 2), inch: "" };
  if (unit === "ft") {
    const { ft, inch } = cmToFeetInches(cm);
    return { main: String(ft), inch: String(inch) };
  }
  return { main: trim(cm, 1), inch: "" };
}

function weightField(kg: number, unit: WeightUnit) {
  if (!kg) return "";
  return unit === "lb" ? trim(kg / KG_PER_LB, 1) : trim(kg, 1);
}

function UnitToggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <span className="segmented segmented-sm">
      {options.map(([v, label]) => (
        <button key={v} type="button" className={value === v ? "on" : ""} onClick={() => onChange(v)}>{label}</button>
      ))}
    </span>
  );
}

export function ProfileForm({ initial, submitLabel, onSubmit, onCancel }: { initial?: ProfileInput; submitLabel: string; onSubmit: (p: ProfileInput) => Promise<void>; onCancel?: () => void }) {
  const [form, setForm] = useState<ProfileInput>(initial ?? EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // The boxes hold exactly what was typed; form.heightCm / form.weightKg hold the converted values.
  const [hText, setHText] = useState(() => heightFields(form.heightCm, form.heightUnit));
  const [wText, setWText] = useState(() => weightField(form.weightKg, form.weightUnit));

  const set = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  function changeHeight(next: { main: string; inch: string }) {
    setHText(next);
    const main = Number(next.main) || 0;
    const unit = form.heightUnit;
    const cm = unit === "m" ? main * 100 : unit === "ft" ? (main * 12 + (Number(next.inch) || 0)) * CM_PER_INCH : main;
    set("heightCm", Math.round(cm * 10) / 10);
  }

  function changeWeight(text: string) {
    setWText(text);
    const v = Number(text) || 0;
    set("weightKg", Math.round((form.weightUnit === "lb" ? v * KG_PER_LB : v) * 100) / 100);
  }

  function switchHeightUnit(unit: HeightUnit) {
    set("heightUnit", unit);
    setHText(heightFields(form.heightCm, unit));
  }

  function switchWeightUnit(unit: WeightUnit) {
    set("weightUnit", unit);
    setWText(weightField(form.weightKg, unit));
  }

  const heightOk = form.heightCm >= MIN_CM && form.heightCm <= MAX_CM;
  const weightOk = form.weightKg >= MIN_KG && form.weightKg <= MAX_KG;
  const complete = form.name.trim() && form.dob && heightOk && weightOk;
  const preview = complete ? computeTargets(form) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      {error && <div className="alert alert-error">{error}</div>}
      <label className="field">
        Name
        <input required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Priya" autoFocus />
      </label>
      <div className="grid-2">
        <label className="field">
          Gender
          <select value={form.gender} onChange={(e) => set("gender", e.target.value as UserDTO["gender"])}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label className="field">
          Date of birth {form.dob && <span className="muted">· {ageFromDob(form.dob)} years</span>}
          <input type="date" required value={form.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set("dob", e.target.value)} />
        </label>
        <div className="field">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span>Height</span>
            <UnitToggle value={form.heightUnit} options={[["cm", "cm"], ["m", "m"], ["ft", "ft/in"]]} onChange={switchHeightUnit} />
          </div>
          {form.heightUnit === "ft" ? (
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <div className="unit-input">
                <input type="number" min={1} max={8} step="1" inputMode="numeric" aria-label="Feet" value={hText.main} onChange={(e) => changeHeight({ ...hText, main: e.target.value })} />
                <span>ft</span>
              </div>
              <div className="unit-input">
                <input type="number" min={0} max={11.9} step="any" inputMode="decimal" aria-label="Inches" value={hText.inch} onChange={(e) => changeHeight({ ...hText, inch: e.target.value })} />
                <span>in</span>
              </div>
            </div>
          ) : (
            <div className="unit-input">
              <input type="number" step="any" inputMode="decimal" aria-label="Height" value={hText.main} onChange={(e) => changeHeight({ ...hText, main: e.target.value })} />
              <span>{form.heightUnit}</span>
            </div>
          )}
          {form.heightCm > 0 && !heightOk && (
            <span className="field-error">Height must be between {formatHeight(MIN_CM, form.heightUnit)} and {formatHeight(MAX_CM, form.heightUnit)}</span>
          )}
          {heightOk && form.heightUnit !== "cm" && <span className="field-hint">= {formatHeight(form.heightCm, "cm")}</span>}
        </div>
        <div className="field">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span>Weight</span>
            <UnitToggle value={form.weightUnit} options={[["kg", "kg"], ["lb", "lbs"]]} onChange={switchWeightUnit} />
          </div>
          <div className="unit-input">
            <input type="number" step="any" inputMode="decimal" aria-label="Weight" value={wText} onChange={(e) => changeWeight(e.target.value)} />
            <span>{form.weightUnit === "lb" ? "lbs" : "kg"}</span>
          </div>
          {form.weightKg > 0 && !weightOk && (
            <span className="field-error">Weight must be between {formatWeight(MIN_KG, form.weightUnit)} and {formatWeight(MAX_KG, form.weightUnit)}</span>
          )}
          {weightOk && form.weightUnit !== "kg" && <span className="field-hint">= {formatWeight(form.weightKg, "kg")}</span>}
        </div>
      </div>
      <label className="field">
        Activity level
        <select value={form.activity} onChange={(e) => set("activity", e.target.value as ActivityLevel)}>
          {Object.entries(ACTIVITY_LEVELS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Goal
        <select value={form.goal} onChange={(e) => set("goal", e.target.value as Goal)}>
          {Object.entries(GOALS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </label>
      <label className="field">
        Daily calorie target override (optional)
        <input type="number" min={500} max={8000} inputMode="numeric" placeholder={preview ? `Calculated: ${preview.targets.calories?.value} kcal` : "Leave empty to calculate"} value={form.calorieOverride ?? ""} onChange={(e) => set("calorieOverride", e.target.value ? Number(e.target.value) : null)} />
      </label>

      {preview && (
        <div className="alert alert-info small">
          BMR <strong>{preview.bmr}</strong> kcal · maintenance <strong>{preview.tdee}</strong> kcal → daily target <strong>{preview.targets.calories?.value} kcal</strong>, protein {preview.targets.protein?.value} g, carbs {preview.targets.carbs?.value} g, fat {preview.targets.fat?.value} g.
          {preview.approximate && <div style={{ marginTop: 6 }}>Under 18: these adult formulas are only a rough guide; consider setting a target with your doctor.</div>}
        </div>
      )}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn-primary" disabled={!complete || saving}>{saving ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );
}
