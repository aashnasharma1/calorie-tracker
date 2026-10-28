"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatNumber, type EntryDTO, type FoodItem } from "@/lib/nutrients";
import { EMPTY_DRAFT, FoodEditor } from "./FoodEditor";
import { LabelScanner } from "./LabelScanner";
import { Modal } from "./Modal";
import { PortionPicker, SourceBadge } from "./PortionPicker";

type Tab = "search" | "label" | "manual" | "ai";

export function entryToFood(e: EntryDTO): FoodItem {
  return { id: e.foodId, name: e.name, brand: e.brand, source: e.source, basis: e.basis, per100: e.per100, units: e.units, imageId: e.imageId };
}

function FoodRow({ food, onPick }: { food: FoodItem; onPick: () => void }) {
  return (
    <button className="result" onClick={onPick}>
      {food.imageId && <img src={`/api/images/${food.imageId}`} alt="" className="entry-thumb" />}
      <div className="result-main">
        <div className="result-name">{food.name}</div>
        <div className="result-sub row" style={{ gap: 6 }}>
          {food.brand && <span>{food.brand} ·</span>}
          <span>{formatNumber(food.per100.calories ?? 0)} kcal · P {formatNumber(food.per100.protein ?? 0)} · C {formatNumber(food.per100.carbs ?? 0)} · F {formatNumber(food.per100.fat ?? 0)} per 100 {food.basis}</span>
        </div>
      </div>
      <SourceBadge source={food.source} />
    </button>
  );
}

function SearchTab({ userId, onPick }: { userId: string; onPick: (f: FoodItem) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FoodItem[] | null>(null);
  const [online, setOnline] = useState<FoodItem[] | null>(null);
  const [recent, setRecent] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [barcode, setBarcode] = useState("");

  useEffect(() => {
    api<EntryDTO[]>(`/api/users/${userId}/entries?recent=1`).then((r) => setRecent(r.map(entryToFood))).catch(() => {});
  }, [userId]);

  function changeQuery(value: string) {
    setQ(value);
    setOnline(null);
    setMessage("");
    setResults(null);
    setLoading(!!value.trim());
  }

  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(() => {
      api<{ results: FoodItem[] }>(`/api/foods/search?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setResults(r.results))
        .catch((e) => setMessage(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function searchOnline() {
    setOnlineLoading(true);
    setMessage("");
    try {
      const r = await api<{ results: FoodItem[]; error?: string }>(`/api/foods/search?q=${encodeURIComponent(q.trim())}&online=1`);
      setOnline(r.results);
      if (r.error) setMessage(r.error);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Search failed");
    }
    setOnlineLoading(false);
  }

  async function lookupBarcode() {
    setMessage("");
    try {
      onPick(await api<FoodItem>(`/api/foods/barcode/${barcode.trim()}`));
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Lookup failed");
    }
  }

  return (
    <div className="stack">
      <input placeholder="Search food… e.g. roti, dal, banana, paneer" value={q} onChange={(e) => changeQuery(e.target.value)} autoFocus />
      {message && <div className="alert small">{message}</div>}

      {!q.trim() && (
        <>
          {recent.length > 0 && (
            <div className="stack" style={{ gap: 8 }}>
              <h3 className="muted small">RECENTLY EATEN</h3>
              <div className="results">{recent.map((f) => <FoodRow key={f.id} food={f} onPick={() => onPick(f)} />)}</div>
            </div>
          )}
          <div className="row">
            <input placeholder="Or enter a barcode number" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ""))} style={{ flex: 1, minWidth: 180 }} />
            <button className="btn" disabled={barcode.length < 6} onClick={lookupBarcode}>Look up</button>
          </div>
        </>
      )}

      {loading && <div className="row muted"><span className="spinner" /> Searching…</div>}
      {results && !loading && (
        results.length ? (
          <div className="results">{results.map((f) => <FoodRow key={f.id} food={f} onPick={() => onPick(f)} />)}</div>
        ) : (
          <div className="empty">No matches in the built-in list or My foods.</div>
        )
      )}

      {q.trim() && !loading && (
        <>
          {online === null ? (
            <button className="btn" onClick={searchOnline} disabled={onlineLoading}>
              {onlineLoading ? "Searching Open Food Facts…" : "🌐 Search packaged products online"}
            </button>
          ) : online.length ? (
            <div className="stack" style={{ gap: 8 }}>
              <h3 className="muted small">OPEN FOOD FACTS</h3>
              <div className="results">{online.map((f) => <FoodRow key={f.id} food={f} onPick={() => onPick(f)} />)}</div>
            </div>
          ) : (
            <div className="empty">Nothing found online either. Try the Scan label or Manual tab.</div>
          )}
        </>
      )}
    </div>
  );
}

interface Estimate {
  name: string;
  basis: "g" | "ml";
  totalGrams: number;
  per100: FoodItem["per100"];
  assumptions: string;
}

function AiTab({ onPick }: { onPick: (f: FoodItem, note: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function estimate() {
    setBusy(true);
    setError("");
    try {
      const r = await api<Estimate>("/api/ai/estimate", { method: "POST", json: { description: text } });
      const grams = Math.max(1, Math.round(r.totalGrams));
      onPick(
        { id: `ai:${r.name.toLowerCase()}`, name: r.name, source: "ai", basis: r.basis, per100: r.per100, units: [{ label: `portion described (${grams} ${r.basis})`, grams }] },
        `Estimate — ${r.assumptions}`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Estimate failed");
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <p className="muted" style={{ margin: 0 }}>Describe what was eaten and how much. Claude estimates the nutrition; you can adjust the amount next.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 2 aloo parathas with a small katori of curd and pickle" autoFocus />
      {error && <div className="alert alert-error">{error}</div>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn btn-primary" disabled={!text.trim() || busy} onClick={estimate}>{busy ? "Estimating…" : "✨ Estimate"}</button>
      </div>
    </div>
  );
}

export function AddFoodModal({ userId, date, onClose, onAdded }: { userId: string; date: string; onClose: () => void; onAdded: () => void }) {
  const [tab, setTab] = useState<Tab>("search");
  const [picked, setPicked] = useState<{ food: FoodItem; note?: string } | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    api<{ enabled: boolean }>("/api/ai/status").then((r) => setAiEnabled(r.enabled)).catch(() => {});
  }, []);

  async function add({ amount, unitLabel }: { amount: number; unitLabel: string }) {
    await api(`/api/users/${userId}/entries`, { method: "POST", json: { date, food: picked!.food, amount, unitLabel } });
    onAdded();
    onClose();
  }

  const tabs: [Tab, string][] = [["search", "🔍 Search"], ["label", "📷 Scan label"], ["manual", "✏️ Manual"]];
  if (aiEnabled) tabs.push(["ai", "✨ Describe it"]);

  return (
    <Modal title={picked ? "How much?" : "Add food"} onClose={onClose} wide>
      {picked ? (
        <PortionPicker food={picked.food} note={picked.note} onSubmit={add} onBack={() => setPicked(null)} />
      ) : (
        <div className="stack">
          <div className="segmented" style={{ alignSelf: "flex-start" }}>
            {tabs.map(([t, label]) => (
              <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{label}</button>
            ))}
          </div>
          {tab === "search" && <SearchTab userId={userId} onPick={(food) => setPicked({ food })} />}
          {tab === "label" && <LabelScanner aiEnabled={aiEnabled} onSaved={(food) => setPicked({ food, note: "Saved to My foods. Enter how much of the product was used." })} />}
          {tab === "manual" && <FoodEditor initial={EMPTY_DRAFT} source="custom" onSaved={(food) => setPicked({ food })} />}
          {tab === "ai" && <AiTab onPick={(food, note) => setPicked({ food, note })} />}
        </div>
      )}
    </Modal>
  );
}
