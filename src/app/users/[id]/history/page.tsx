"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useUser } from "@/components/UserShell";
import { api } from "@/lib/client";
import { computeTargets, formatNumber, toDateKey, type NutrientKey } from "@/lib/nutrients";

interface Day {
  date: string;
  entries: number;
  totals: Record<NutrientKey, number>;
}

const RANGES = [7, 14, 30];

function CalorieChart({ days, target }: { days: Day[]; target: number }) {
  const W = 720, H = 220, padL = 40, padB = 26, padT = 10;
  const max = Math.max(target * 1.25, ...days.map((d) => d.totals.calories)) || 1;
  const bw = (W - padL) / days.length;
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / max);
  const ticks = [0, Math.round(max / 2 / 100) * 100, Math.round(max / 100) * 100];
  const every = Math.ceil(days.length / 10);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Daily calories">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="var(--border)" />
          <text x={padL - 6} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      {days.map((d, i) => {
        const v = d.totals.calories;
        const over = v > target;
        const x = padL + i * bw + bw * 0.18;
        return (
          <g key={d.date}>
            <rect x={x} y={y(v)} width={bw * 0.64} height={Math.max(0, H - padB - y(v))} rx={3} fill={over ? "var(--danger)" : "var(--accent)"} opacity={d.entries ? 0.9 : 0.25}>
              <title>{`${d.date}: ${Math.round(v)} kcal`}</title>
            </rect>
            {i % every === 0 && <text x={x + bw * 0.32} y={H - 8} textAnchor="middle">{d.date.slice(8)}/{d.date.slice(5, 7)}</text>}
          </g>
        );
      })}
      <line x1={padL} x2={W} y1={y(target)} y2={y(target)} stroke="var(--text)" strokeDasharray="5 4" opacity={0.6} />
      <text x={W - 4} y={y(target) - 5} textAnchor="end">target {target}</text>
    </svg>
  );
}

export default function HistoryPage() {
  const { user } = useUser();
  const [range, setRange] = useState(14);
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState("");
  const { targets } = useMemo(() => computeTargets(user), [user]);
  const target = targets.calories?.value ?? 2000;

  useEffect(() => {
    api<Day[]>(`/api/users/${user.id}/summary?end=${toDateKey(new Date())}&days=${range}`).then(setDays).catch((e) => setError(e.message));
  }, [user.id, range]);

  const logged = (days ?? []).filter((d) => d.entries > 0);
  const avg = (k: NutrientKey) => (logged.length ? logged.reduce((s, d) => s + d.totals[k], 0) / logged.length : 0);

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="segmented">
          {RANGES.map((r) => (
            <button key={r} className={range === r ? "on" : ""} onClick={() => setRange(r)}>{r} days</button>
          ))}
        </div>
        <span className="muted small">{logged.length} of {range} days logged</span>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {!days && !error && <div className="row muted"><span className="spinner" /> Loading…</div>}

      {days && (
        <>
          <div className="card">
            <div className="card-title"><h2>Calories per day</h2></div>
            <CalorieChart days={days} target={target} />
          </div>

          <div className="card">
            <div className="card-title"><h2>Daily average</h2><span className="muted small">logged days only</span></div>
            <div className="chips">
              <span className="chip">Calories <strong>{Math.round(avg("calories"))}</strong> / {target} kcal</span>
              <span className="chip">Protein <strong>{formatNumber(avg("protein"))}</strong> / {targets.protein?.value} g</span>
              <span className="chip">Carbs <strong>{formatNumber(avg("carbs"))}</strong> / {targets.carbs?.value} g</span>
              <span className="chip">Fat <strong>{formatNumber(avg("fat"))}</strong> / {targets.fat?.value} g</span>
              <span className="chip">Fiber <strong>{formatNumber(avg("fiber"))}</strong> / {targets.fiber?.value} g</span>
              <span className="chip">Sugar <strong>{formatNumber(avg("sugar"))}</strong> g</span>
              <span className="chip">Sodium <strong>{Math.round(avg("sodium"))}</strong> mg</span>
            </div>
          </div>

          <div className="card table-scroll">
            <table className="history-table">
              <thead>
                <tr><th>Date</th><th>kcal</th><th>Protein</th><th>Carbs</th><th>Fat</th><th>Fiber</th><th>Sugar</th><th>Sodium</th></tr>
              </thead>
              <tbody>
                {[...days].reverse().map((d) => (
                  <tr key={d.date} className={d.entries ? "" : "muted"}>
                    <td><Link href={`/users/${user.id}?date=${d.date}`} style={{ textDecoration: "underline" }}>{d.date}</Link></td>
                    <td style={{ color: d.totals.calories > target ? "var(--danger)" : undefined, fontWeight: 600 }}>{Math.round(d.totals.calories)}</td>
                    <td>{formatNumber(d.totals.protein)} g</td>
                    <td>{formatNumber(d.totals.carbs)} g</td>
                    <td>{formatNumber(d.totals.fat)} g</td>
                    <td>{formatNumber(d.totals.fiber)} g</td>
                    <td>{formatNumber(d.totals.sugar)} g</td>
                    <td>{Math.round(d.totals.sodium)} mg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
