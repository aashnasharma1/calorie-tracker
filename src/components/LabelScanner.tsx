"use client";

import { useEffect, useRef, useState } from "react";
import { api, compressImage, uploadImage } from "@/lib/client";
import { parseLabelText } from "@/lib/labelParser";
import type { FoodItem, Nutrients } from "@/lib/nutrients";
import { EMPTY_DRAFT, FoodEditor, type FoodDraft } from "./FoodEditor";

interface ClaudeLabel {
  productName: string;
  brand: string | null;
  basis: "g" | "ml";
  valuesPer: "100" | "serving";
  servingSize: number | null;
  values: Nutrients;
  notes: string | null;
}

/**
 * Photo of a nutrition label → values → saved food. Reads the label with Claude when an API key
 * is configured, otherwise with free in-browser OCR (Tesseract). Either way the user reviews the numbers.
 */
export function LabelScanner({ aiEnabled, onSaved }: { aiEnabled: boolean; onSaved: (food: FoodItem) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [imageId, setImageId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<FoodDraft | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    setDraft(null);
    setImageId(null);
    try {
      setStatus("Preparing photo…");
      const small = await compressImage(file);
      setBlob(small);
      setPreview(URL.createObjectURL(small));
      setStatus("Uploading…");
      setImageId(await uploadImage(small));
      setStatus("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the photo");
      setStatus("");
    }
  }

  async function readWithClaude() {
    if (!imageId) return;
    setError("");
    setStatus("Claude is reading the label…");
    try {
      const r = await api<ClaudeLabel>("/api/ai/label", { method: "POST", json: { imageId } });
      setDraft({ name: r.productName, brand: r.brand ?? "", basis: r.basis, valuesPer: r.valuesPer, servingSize: r.servingSize, packSize: null, values: r.values });
      setNotes(r.notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the label");
    }
    setStatus("");
  }

  async function readWithOcr() {
    if (!blob) return;
    setError("");
    setStatus("Reading text (first run downloads ~10 MB of OCR data)…");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(blob);
      await worker.terminate();
      const parsed = parseLabelText(data.text);
      const found = Object.keys(parsed.values).length;
      setDraft({ ...EMPTY_DRAFT, ...parsed, name: "" });
      setNotes(found ? "Free OCR often misreads digits. Please compare every value with the photo." : "OCR couldn't find nutrition values. Please type them in from the photo.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR failed");
    }
    setStatus("");
  }

  return (
    <div className="stack">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />

      {!preview ? (
        <div className="photo-drop stack" style={{ alignItems: "center" }}>
          <div style={{ fontSize: 34 }}>📷</div>
          <div>Take or upload a clear photo of the <strong>nutrition facts</strong> table.</div>
          <button className="btn btn-primary" onClick={() => fileRef.current?.click()}>Choose photo</button>
        </div>
      ) : (
        <div className="stack" style={{ alignItems: "center" }}>
          <img src={preview} alt="Nutrition label" className="photo-preview" />
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>Use a different photo</button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {status && <div className="row muted"><span className="spinner" /> {status}</div>}

      {preview && !draft && !status && (
        <div className="row" style={{ justifyContent: "center" }}>
          {aiEnabled && <button className="btn btn-primary" disabled={!imageId} onClick={readWithClaude}>✨ Read with Claude</button>}
          <button className={`btn${aiEnabled ? "" : " btn-primary"}`} disabled={!blob} onClick={readWithOcr}>Read with free OCR</button>
          <button className="btn" disabled={!imageId} onClick={() => setDraft({ ...EMPTY_DRAFT })}>Type values myself</button>
        </div>
      )}
      {preview && !aiEnabled && !draft && (
        <p className="muted small" style={{ textAlign: "center", margin: 0 }}>Tip: add an Anthropic API key to read labels much more accurately.</p>
      )}

      {draft && (
        <FoodEditor key={JSON.stringify(draft)} initial={draft} imageId={imageId ?? undefined} source="label" notes={notes} onSaved={onSaved} />
      )}
    </div>
  );
}
