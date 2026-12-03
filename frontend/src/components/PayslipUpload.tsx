"use client";
/**
 * Payslip upload (Modules 7 and 8, screen side).
 *
 * 1. The user picks a PDF or photo; it goes to POST /api/documents/extract.
 * 2. The backend asks the PaddleOCR service for the text and reads the fields.
 * 3. The values are shown here to check and correct. Nothing is used yet,
 *    because OCR can misread and extracted values are never trusted blindly.
 * 4. "Use these values" fills the base salary row and attaches the payslip,
 *    so the backend runs the year-to-date cross-check on every calculation.
 */
import { useState } from "react";
import { Check, CircleAlert, FileUp, X } from "lucide-react";
import { api, ApiError, type Frequency, type PayslipFields, type Verification } from "@/lib/api";
import { FREQUENCY_LABELS, rupees } from "@/lib/format";

interface Extraction {
  fileName: string;
  fields: Omit<PayslipFields, "fileName">;
  verification: Verification;
}

type Form = { employeeName: string; payFrequency: string; grossPay: string; ytdGross: string; periodsCompleted: string };

const toText = (x: number | null | undefined) => (x == null ? "" : String(x));
const toNumber = (s: string) => (s.trim() === "" ? null : Number(s.replace(/[,\s₹]/g, "")));

export function PayslipUpload({
  current,
  onUse,
  onClear,
}: {
  current: PayslipFields | null;
  onUse: (fields: PayslipFields) => void;
  onClear: () => void;
}) {
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [form, setForm] = useState<Form | null>(null);

  async function read(file: File) {
    setProblem(null);
    setExtraction(null);
    setReading(true);
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await api<Extraction>("/documents/extract", { method: "POST", body });
      setExtraction(res);
      setForm({
        employeeName: res.fields.employeeName ?? "",
        payFrequency: res.fields.payFrequency ?? "MONTHLY",
        grossPay: toText(res.fields.grossPay),
        ytdGross: toText(res.fields.ytdGross),
        periodsCompleted: toText(res.fields.periodsCompleted),
      });
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : "The payslip could not be read. Is the backend running?");
    } finally {
      setReading(false);
    }
  }

  function use() {
    if (!extraction || !form) return;
    onUse({
      fileName: extraction.fileName,
      employeeName: form.employeeName || null,
      payFrequency: form.payFrequency as Frequency,
      grossPay: toNumber(form.grossPay),
      ytdGross: toNumber(form.ytdGross),
      periodsCompleted: toNumber(form.periodsCompleted),
    });
    setExtraction(null);
    setForm(null);
  }

  if (current && !extraction) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-rule bg-paper px-4 py-3 text-sm">
        <p className="flex items-center gap-2">
          <Check aria-hidden className="size-4 text-ok" />
          Using <span className="font-semibold">{current.fileName}</span>
          {current.grossPay != null && <span className="figures text-ink-2">· gross {rupees(current.grossPay)}</span>}
        </p>
        <button type="button" className="btn btn-quiet text-sm" onClick={onClear}>
          <X aria-hidden className="size-4" /> Remove
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!extraction && (
        <label
          className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-ink-3 bg-paper px-4 py-6 text-center text-sm hover:border-ink"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) void read(file);
          }}
        >
          <FileUp aria-hidden className="size-5" />
          <span className="font-semibold">{reading ? "Reading the payslip…" : "Choose or drop a payslip"}</span>
          <span className="text-xs text-ink-2">PDF, PNG or JPG, up to 10 MB. The file itself is not stored.</span>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className="sr-only"
            aria-label="Payslip file"
            disabled={reading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void read(file);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {reading && (
        <div aria-hidden className="space-y-2">
          <div className="h-3 w-2/3 animate-pulse rounded bg-rule" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-rule" />
        </div>
      )}

      {problem && (
        <p role="alert" className="flex gap-2 text-sm text-ribbon">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {problem}
        </p>
      )}

      {extraction && form && (
        <div className="space-y-4 rounded-md border border-rule bg-paper p-4" aria-label="Review extracted values">
          <div>
            <p className="font-semibold">Check the values read from {extraction.fileName}</p>
            <p className="text-xs text-ink-2">Correct anything the scan misread before using it.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Labeled label="Employee name">
              <input className="field" value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} />
            </Labeled>
            <Labeled label="Pay frequency">
              <select className="field" value={form.payFrequency} onChange={(e) => setForm({ ...form, payFrequency: e.target.value })}>
                {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Labeled>
            <Labeled label="Gross pay per period (₹)">
              <input className="field figures" inputMode="decimal" value={form.grossPay} onChange={(e) => setForm({ ...form, grossPay: e.target.value })} />
            </Labeled>
            <Labeled label="Year-to-date gross (₹)">
              <input className="field figures" inputMode="decimal" value={form.ytdGross} onChange={(e) => setForm({ ...form, ytdGross: e.target.value })} />
            </Labeled>
            <Labeled label="Pay periods completed">
              <input
                className="field figures"
                inputMode="numeric"
                value={form.periodsCompleted}
                onChange={(e) => setForm({ ...form, periodsCompleted: e.target.value })}
              />
            </Labeled>
          </div>
          <p
            className={`flex gap-2 text-sm ${extraction.verification.status === "MATCH" ? "text-ok" : extraction.verification.status === "MISMATCH" ? "text-ribbon" : "text-ink-2"}`}
            data-testid="ytd-status"
          >
            {extraction.verification.status === "MATCH" ? (
              <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            )}
            {extraction.verification.message}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={use}>
              <Check aria-hidden className="size-4" /> Use these values
            </button>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                setExtraction(null);
                setForm(null);
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-ink-2">{label}</span>
      {children}
    </label>
  );
}
