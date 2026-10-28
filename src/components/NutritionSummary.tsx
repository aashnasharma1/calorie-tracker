"use client";

import type { ReactNode } from "react";
import { NUTRIENTS, formatNumber, type NutrientKey, type Targets, type Totals } from "@/lib/nutrients";

const MACROS: { key: NutrientKey; color: string }[] = [
  { key: "protein", color: "var(--protein)" },
  { key: "carbs", color: "var(--carbs)" },
  { key: "fat", color: "var(--fat)" },
  { key: "fiber", color: "var(--fiber)" },
];

const MICROS: NutrientKey[] = ["sugar", "satFat", "transFat", "cholesterol", "sodium", "potassium", "calcium", "iron", "magnesium", "zinc", "vitaminA", "vitaminC", "vitaminD", "vitaminB12"];

const info = (key: NutrientKey) => NUTRIENTS.find((n) => n.key === key)!;

function CalorieRing({ eaten, target }: { eaten: number; target: number }) {
  const r = 80;
  const c = 2 * Math.PI * r;
  const pct = target ? Math.min(1, eaten / target) : 0;
  const over = eaten > target;
  const left = Math.round(target - eaten);
  return (
    <div className="ring-wrap">
      <svg viewBox="0 0 190 190" width="190" height="190">
        <circle cx="95" cy="95" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="14" />
        {pct > 0 && <circle
          cx="95" cy="95" r={r} fill="none"
          stroke={over ? "var(--danger)" : "var(--accent)"} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 95 95)"
          style={{ transition: "stroke-dasharray 0.4s" }}
        />}
      </svg>
      <div className="ring-center">
        <div>
          <strong>{Math.round(eaten)}</strong>
          <span className="muted small">of {target} kcal</span>
          <div className="small" style={{ color: over ? "var(--danger)" : "var(--accent)", fontWeight: 700, marginTop: 4 }}>
            {over ? `${-left} over` : `${left} left`}
          </div>
        </div>
      </div>
    </div>
  );
}

function Lower({ n }: { n: number }) {
  return n > 0 ? <span title={`${n} item(s) had no data for this nutrient, so the real total is likely higher`} style={{ color: "var(--warn)" }}>≥ </span> : null;
}

/** `children` is rendered between the calorie/macro card and the micronutrient table. */
export function NutritionSummary({ totals, targets, approximate, children }: { totals: Totals; targets: Targets; approximate?: boolean; children?: ReactNode }) {
  const kcalTarget = targets.calories?.value ?? 0;
  return (
    <div className="stack">
      <div className="card summary">
        <CalorieRing eaten={totals.values.calories} target={kcalTarget} />
        <div className="macro-list">
          {MACROS.map(({ key, color }) => {
            const t = targets[key]?.value ?? 0;
            const v = totals.values[key];
            return (
              <div key={key} className="macro-row">
                <div className="row">
                  <span className="name"><span className="dot" style={{ background: color }} />{info(key).label}</span>
                  <span className="small"><Lower n={totals.missing[key]} /><strong>{formatNumber(v)}</strong> / {t} g</span>
                </div>
                <div className="bar"><span style={{ width: `${t ? Math.min(100, (v / t) * 100) : 0}%`, background: color }} /></div>
              </div>
            );
          })}
          {approximate && <div className="muted small">Targets for under-18s are approximate.</div>}
        </div>
      </div>

      {children}

      <div className="card">
        <div className="card-title">
          <h2>Micronutrients &amp; limits</h2>
          <span className="muted small">“≥” = some foods had no data</span>
        </div>
        <div className="micro-cols">
          {[MICROS.slice(0, 7), MICROS.slice(7)].map((col, i) => (
            <table key={i} className="micro-table">
              <tbody>
                {col.map((key) => {
                  const t = targets[key];
                  const v = totals.values[key];
                  const pct = t ? (v / t.value) * 100 : 0;
                  const over = t?.kind === "max" && v > t.value;
                  return (
                    <tr key={key}>
                      <td>
                        {info(key).label}
                        {t?.kind === "max" && <span className="muted small"> (limit)</span>}
                      </td>
                      <td className="barcell">
                        <div className={`bar${over ? " over" : ""}`}>
                          <span style={{ width: `${Math.min(100, pct)}%`, background: t?.kind === "max" && !over ? "var(--muted)" : undefined }} />
                        </div>
                      </td>
                      <td className="num small">
                        <Lower n={totals.missing[key]} />
                        <strong>{formatNumber(v)}</strong> / {t ? formatNumber(t.value) : "–"} {info(key).unit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      </div>
    </div>
  );
}
