"use client";
/**
 * The live case workspace, shared by both roles.
 *
 * Left:  the form (applicant details, income sources, 2-year history, debts, payslip).
 * Right: the calculator tape. The backend recalculates 300 ms after the last
 *        change (POST /api/calculate); the form never does maths itself.
 *
 * role="applicant":   a new case; "Submit application" saves it (POST /api/applications).
 * role="underwriter": an existing case; "Save review" saves a new snapshot
 *                     (PUT /api/applications/:id) and the tape adds DTI, benchmark and flags.
 *
 * Errors come from the backend's validation and appear under the exact field,
 * once that field has been visited or a save was attempted.
 */
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, CircleDashed, FileText, Plus, Save, Send, Trash2 } from "lucide-react";
import {
  api,
  ApiError,
  type CaseDetail,
  type CaseInput,
  type FieldError,
  type Frequency,
  type IncomeType,
  type PayslipFields,
  type Result,
  type VariableType,
} from "@/lib/api";
import { EMPLOYMENT_LABELS, FREQUENCY_LABELS, INCOME_LABELS, VARIABLE_TYPES, rupees, serial } from "@/lib/format";
import { PayslipUpload } from "./PayslipUpload";
import { Tape } from "./Tape";

type IncomeRow = { type: IncomeType; amount: string; frequency: Frequency; hoursPerWeek: string };
type HistoryRow = { type: VariableType; previousYear: string; recentYear: string };
type DebtRow = { label: string; monthlyPayment: string };

export interface Draft {
  applicant: CaseInput["applicant"];
  incomeItems: IncomeRow[];
  variableIncome: HistoryRow[];
  debts: DebtRow[];
  document: PayslipFields | null;
}

const EMPTY: Draft = {
  applicant: { name: "", occupation: "", location: "", employmentType: "SALARIED" },
  incomeItems: [{ type: "BASE", amount: "", frequency: "MONTHLY", hoursPerWeek: "" }],
  variableIncome: [],
  debts: [],
  document: null,
};

// Text box → number for the API. Empty stays null so the backend can say "required".
const toNumber = (s: string) => {
  const t = s.replace(/[,\s₹]/g, "");
  return t === "" ? null : Number(t);
};
// Keep digits, separators and a minus sign; the backend decides what is valid.
const cleanAmount = (s: string) => s.replace(/[^\d.,-]/g, "");
// Amounts are shown with Indian grouping once the field is left: 85000 → 85,000.
const indianGrouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const grouped = (s: string) => {
  const x = toNumber(s);
  return x === null || Number.isNaN(x) ? s : indianGrouping.format(x);
};
const toText = (x: number | null | undefined) => (x == null ? "" : grouped(String(x)));

function toPayload(d: Draft) {
  return {
    applicant: d.applicant,
    incomeItems: d.incomeItems.map((r) => ({
      type: r.type,
      amount: toNumber(r.amount),
      frequency: r.frequency,
      hoursPerWeek: r.frequency === "HOURLY" ? toNumber(r.hoursPerWeek) : null,
    })),
    variableIncome: d.variableIncome.map((r) => ({
      type: r.type,
      previousYear: toNumber(r.previousYear),
      recentYear: toNumber(r.recentYear),
    })),
    debts: d.debts.map((r) => ({ label: r.label, monthlyPayment: toNumber(r.monthlyPayment) })),
    document: d.document,
  };
}

function draftFromInput(input: CaseInput): Draft {
  return {
    applicant: input.applicant,
    incomeItems: input.incomeItems.map((r) => ({
      type: r.type,
      amount: toText(r.amount),
      frequency: r.frequency,
      hoursPerWeek: toText(r.hoursPerWeek),
    })),
    variableIncome: input.variableIncome.map((r) => ({
      type: r.type,
      previousYear: toText(r.previousYear),
      recentYear: toText(r.recentYear),
    })),
    debts: input.debts.map((r) => ({ label: r.label, monthlyPayment: toText(r.monthlyPayment) })),
    document: input.document,
  };
}

// Demo case: shows a replaced row, a rising history and a declining one.
function sampleDraft(occupations: string[], locations: string[]): Draft {
  const pick = (list: string[], hint: string) => list.find((x) => x.toLowerCase().includes(hint)) ?? list[0] ?? "";
  return {
    applicant: {
      name: "Priya Raman",
      occupation: pick(occupations, "software"),
      location: pick(locations, "chennai"),
      employmentType: "SALARIED",
    },
    incomeItems: [
      { type: "BASE", amount: "85,000", frequency: "MONTHLY", hoursPerWeek: "" },
      { type: "BONUS", amount: "1,20,000", frequency: "ANNUAL", hoursPerWeek: "" },
    ],
    variableIncome: [
      { type: "BONUS", previousYear: "1,00,000", recentYear: "1,20,000" },
      { type: "COMMISSION", previousYear: "2,40,000", recentYear: "1,80,000" },
    ],
    debts: [
      { label: "Car loan EMI", monthlyPayment: "12,000" },
      { label: "Credit card", monthlyPayment: "6,500" },
    ],
    document: null,
  };
}

export function CaseWorkspace({ role, caseId }: { role: "applicant" | "underwriter"; caseId?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [loaded, setLoaded] = useState(role === "applicant");
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [options, setOptions] = useState<{ occupations: string[]; locations: string[] }>({ occupations: [], locations: [] });
  const [result, setResult] = useState<Result | null>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Occupations and cities that have salary data, for the dropdowns.
  useEffect(() => {
    api<{ occupations: string[]; locations: string[] }>("/benchmarks/options")
      .then(setOptions)
      .catch(() => setOptions({ occupations: [], locations: [] }));
  }, []);

  // Underwriter: load the case's latest saved input.
  useEffect(() => {
    if (!caseId) return;
    api<CaseDetail>(`/applications/${caseId}`)
      .then((d) => {
        setDetail(d);
        setDraft(draftFromInput(d.input));
        setLoaded(true);
      })
      .catch(() => setProblem("This application could not be loaded."));
  }, [caseId]);

  // Live preview: recalculate 300 ms after the last change; drop stale requests.
  useEffect(() => {
    if (!loaded) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api<{ result: Result; errors: FieldError[] }>("/calculate", {
        method: "POST",
        body: JSON.stringify(toPayload(draft)),
        signal: controller.signal,
      })
        .then((p) => {
          setResult(p.result);
          setErrors(p.errors);
          setProblem(null);
        })
        .catch(() => {
          if (!controller.signal.aborted) setProblem("Cannot reach the calculator API on port 4000. Is the backend running?");
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draft, loaded]);

  const errorFor = (path: string) => (attempted || touched.has(path) ? errors.find((e) => e.path === path)?.message : undefined);
  const touch = (path: string) => setTouched((t) => (t.has(path) ? t : new Set(t).add(path)));
  const fieldProps = (path: string, onLeave?: () => void) => {
    const error = errorFor(path);
    return {
      id: path,
      onBlur: () => {
        touch(path);
        onLeave?.();
      },
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${path}-error` : undefined,
    };
  };

  const change = (next: (d: Draft) => Draft) => {
    setSaved(false);
    setDraft(next);
  };
  const setApplicant = (key: keyof Draft["applicant"], value: string) =>
    change((d) => ({ ...d, applicant: { ...d.applicant, [key]: value } }));
  const setIncome = (i: number, patch: Partial<IncomeRow>) =>
    change((d) => ({ ...d, incomeItems: d.incomeItems.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setHistory = (i: number, patch: Partial<HistoryRow>) =>
    change((d) => ({ ...d, variableIncome: d.variableIncome.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setDebt = (i: number, patch: Partial<DebtRow>) =>
    change((d) => ({ ...d, debts: d.debts.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  // On leaving an amount field, rewrite it with Indian grouping (only if that changes it).
  const regroup = (value: string, apply: (v: string) => void) => () => {
    if (grouped(value) !== value) apply(grouped(value));
  };

  // Payslip values the user confirmed: keep them for the YTD check and fill the base salary row.
  function usePayslip(fields: PayslipFields) {
    change((d) => {
      const base: IncomeRow = {
        type: "BASE",
        amount: toText(fields.grossPay),
        frequency: fields.payFrequency ?? "MONTHLY",
        hoursPerWeek: "",
      };
      const i = d.incomeItems.findIndex((r) => r.type === "BASE");
      const incomeItems = i >= 0 ? d.incomeItems.map((r, j) => (j === i ? base : r)) : [base, ...d.incomeItems];
      const name = d.applicant.name || fields.employeeName || "";
      return { ...d, incomeItems, document: fields, applicant: { ...d.applicant, name } };
    });
  }

  async function save() {
    setAttempted(true);
    setSaving(true);
    try {
      if (role === "applicant") {
        const res = await api<{ id: string }>("/applications", { method: "POST", body: JSON.stringify(toPayload(draft)) });
        router.push(`/apply/submitted/${res.id}`);
      } else {
        const d = await api<CaseDetail>(`/applications/${caseId}`, { method: "PUT", body: JSON.stringify(toPayload(draft)) });
        setDetail(d);
        setSaved(true);
      }
    } catch (e) {
      const fieldErrors = e instanceof ApiError ? e.body?.errors : undefined;
      if (fieldErrors) setErrors(fieldErrors);
      else setProblem("Saving failed. Check that the backend is running.");
    } finally {
      setSaving(false);
    }
  }

  const serialText = detail ? `${serial(detail.applicant.appNumber)} · ${detail.applicant.status.toLowerCase()}` : "New application · draft";
  const blocking = attempted && errors.length > 0;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 lg:pb-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            {role === "applicant" ? "Loan application" : detail ? `Review ${serial(detail.applicant.appNumber)}` : "Review"}
          </h1>
          <p className="mt-1 max-w-prose text-sm text-ink-2">
            {role === "applicant"
              ? "Enter every income source and monthly debt. The tape shows how each figure is worked out."
              : detail
                ? `${detail.applicant.name} · ${detail.applicant.occupation}, ${detail.applicant.location}`
                : "Loading the application…"}
          </p>
        </div>
        {role === "applicant" ? (
          <button type="button" className="btn btn-quiet" onClick={() => change(() => sampleDraft(options.occupations, options.locations))}>
            Load sample
          </button>
        ) : (
          detail && <CasePath status={detail.applicant.status} reviews={detail.history.filter((h) => h.author === "UNDERWRITER").length} />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          id="case-form"
          noValidate
          className="space-y-2 lg:col-span-7"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Section title="Applicant" help="Occupation and city are used for the salary benchmark.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" path="applicant.name" error={errorFor("applicant.name")}>
                <input
                  className="field"
                  autoComplete="name"
                  value={draft.applicant.name}
                  onChange={(e) => setApplicant("name", e.target.value)}
                  {...fieldProps("applicant.name")}
                />
              </Field>
              <Field label="Employment type" path="applicant.employmentType" error={errorFor("applicant.employmentType")}>
                <select
                  className="field"
                  value={draft.applicant.employmentType}
                  onChange={(e) => setApplicant("employmentType", e.target.value)}
                  {...fieldProps("applicant.employmentType")}
                >
                  {Object.entries(EMPLOYMENT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Occupation" path="applicant.occupation" error={errorFor("applicant.occupation")}>
                <select
                  className="field"
                  value={draft.applicant.occupation}
                  onChange={(e) => setApplicant("occupation", e.target.value)}
                  {...fieldProps("applicant.occupation")}
                >
                  <option value="">Choose…</option>
                  {options.occupations.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                  <option value="Other">Other (no salary data)</option>
                </select>
              </Field>
              <Field label="City" path="applicant.location" error={errorFor("applicant.location")}>
                <select
                  className="field"
                  value={draft.applicant.location}
                  onChange={(e) => setApplicant("location", e.target.value)}
                  {...fieldProps("applicant.location")}
                >
                  <option value="">Choose…</option>
                  {options.locations.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                  <option value="Other city">Other city (All India figures)</option>
                </select>
              </Field>
            </div>
          </Section>

          <Section title="Income sources" help="Each source is converted to a monthly amount using how often it is paid.">
            {errorFor("incomeItems") && <ErrorText id="incomeItems-error">{errorFor("incomeItems")}</ErrorText>}
            <ol className="space-y-4">
              {draft.incomeItems.map((row, i) => (
                <li key={i} className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[1.1fr_1fr_1.3fr_auto]" aria-label={`Income source ${i + 1}`}>
                  <Field label="Type" path={`incomeItems.${i}.type`} error={errorFor(`incomeItems.${i}.type`)}>
                    <select
                      className="field"
                      value={row.type}
                      onChange={(e) => setIncome(i, { type: e.target.value as IncomeType })}
                      {...fieldProps(`incomeItems.${i}.type`)}
                    >
                      {Object.entries(INCOME_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Amount (₹)" path={`incomeItems.${i}.amount`} error={errorFor(`incomeItems.${i}.amount`)}>
                    <input
                      className="field figures"
                      inputMode="decimal"
                      placeholder="0"
                      value={row.amount}
                      onChange={(e) => setIncome(i, { amount: cleanAmount(e.target.value) })}
                      {...fieldProps(`incomeItems.${i}.amount`, regroup(row.amount, (v) => setIncome(i, { amount: v })))}
                    />
                  </Field>
                  <Field label="Paid" path={`incomeItems.${i}.frequency`} error={errorFor(`incomeItems.${i}.frequency`)}>
                    <select
                      className="field"
                      value={row.frequency}
                      onChange={(e) => setIncome(i, { frequency: e.target.value as Frequency })}
                      {...fieldProps(`incomeItems.${i}.frequency`)}
                    >
                      {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <RemoveButton label={`Remove income source ${i + 1}`} onClick={() => change((d) => ({ ...d, incomeItems: d.incomeItems.filter((_, j) => j !== i) }))} />
                  {row.frequency === "HOURLY" && (
                    <Field
                      label="Hours per week"
                      path={`incomeItems.${i}.hoursPerWeek`}
                      error={errorFor(`incomeItems.${i}.hoursPerWeek`)}
                      className="col-span-2 sm:col-span-1 sm:col-start-3"
                    >
                      <input
                        className="field figures"
                        inputMode="decimal"
                        placeholder="e.g. 40"
                        value={row.hoursPerWeek}
                        onChange={(e) => setIncome(i, { hoursPerWeek: cleanAmount(e.target.value) })}
                        {...fieldProps(`incomeItems.${i}.hoursPerWeek`)}
                      />
                    </Field>
                  )}
                </li>
              ))}
            </ol>
            <AddButton
              onClick={() =>
                change((d) => ({ ...d, incomeItems: [...d.incomeItems, { type: "OVERTIME", amount: "", frequency: "MONTHLY", hoursPerWeek: "" }] }))
              }
            >
              Add income source
            </AddButton>
          </Section>

          <Section
            title="Two-year history"
            help="For overtime, bonus or commission, enter the totals for the previous and most recent year. If the recent year is lower, only the recent year counts."
          >
            <ol className="space-y-4">
              {draft.variableIncome.map((row, i) => (
                <li key={i} className="grid grid-cols-[1fr_1fr_auto] items-start gap-3 sm:grid-cols-[1.1fr_1fr_1fr_auto]" aria-label={`History ${i + 1}`}>
                  <Field label="Type" path={`variableIncome.${i}.type`} error={errorFor(`variableIncome.${i}.type`)} className="col-span-2 sm:col-span-1">
                    <select
                      className="field"
                      value={row.type}
                      onChange={(e) => setHistory(i, { type: e.target.value as VariableType })}
                      {...fieldProps(`variableIncome.${i}.type`)}
                    >
                      {VARIABLE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {INCOME_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Previous year (₹)" path={`variableIncome.${i}.previousYear`} error={errorFor(`variableIncome.${i}.previousYear`)}>
                    <input
                      className="field figures"
                      inputMode="decimal"
                      placeholder="0"
                      value={row.previousYear}
                      onChange={(e) => setHistory(i, { previousYear: cleanAmount(e.target.value) })}
                      {...fieldProps(`variableIncome.${i}.previousYear`, regroup(row.previousYear, (v) => setHistory(i, { previousYear: v })))}
                    />
                  </Field>
                  <Field label="Most recent year (₹)" path={`variableIncome.${i}.recentYear`} error={errorFor(`variableIncome.${i}.recentYear`)}>
                    <input
                      className="field figures"
                      inputMode="decimal"
                      placeholder="0"
                      value={row.recentYear}
                      onChange={(e) => setHistory(i, { recentYear: cleanAmount(e.target.value) })}
                      {...fieldProps(`variableIncome.${i}.recentYear`, regroup(row.recentYear, (v) => setHistory(i, { recentYear: v })))}
                    />
                  </Field>
                  <RemoveButton
                    label={`Remove history ${i + 1}`}
                    className="col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto"
                    onClick={() => change((d) => ({ ...d, variableIncome: d.variableIncome.filter((_, j) => j !== i) }))}
                  />
                </li>
              ))}
            </ol>
            <AddButton
              onClick={() =>
                change((d) => ({ ...d, variableIncome: [...d.variableIncome, { type: "COMMISSION", previousYear: "", recentYear: "" }] }))
              }
            >
              Add 2-year history
            </AddButton>
          </Section>

          <Section title="Monthly debts" help="Loan EMIs, card minimums and other fixed monthly payments.">
            <ol className="space-y-4">
              {draft.debts.map((row, i) => (
                <li key={i} className="grid grid-cols-[1fr_auto] items-start gap-3 sm:grid-cols-[1.6fr_1fr_auto]" aria-label={`Debt ${i + 1}`}>
                  <Field label="Debt" path={`debts.${i}.label`} error={errorFor(`debts.${i}.label`)} className="col-span-2 sm:col-span-1">
                    <input
                      className="field"
                      placeholder="e.g. Car loan EMI"
                      value={row.label}
                      onChange={(e) => setDebt(i, { label: e.target.value })}
                      {...fieldProps(`debts.${i}.label`)}
                    />
                  </Field>
                  <Field label="Monthly payment (₹)" path={`debts.${i}.monthlyPayment`} error={errorFor(`debts.${i}.monthlyPayment`)}>
                    <input
                      className="field figures"
                      inputMode="decimal"
                      placeholder="0"
                      value={row.monthlyPayment}
                      onChange={(e) => setDebt(i, { monthlyPayment: cleanAmount(e.target.value) })}
                      {...fieldProps(`debts.${i}.monthlyPayment`, regroup(row.monthlyPayment, (v) => setDebt(i, { monthlyPayment: v })))}
                    />
                  </Field>
                  <RemoveButton label={`Remove debt ${i + 1}`} onClick={() => change((d) => ({ ...d, debts: d.debts.filter((_, j) => j !== i) }))} />
                </li>
              ))}
            </ol>
            <AddButton onClick={() => change((d) => ({ ...d, debts: [...d.debts, { label: "", monthlyPayment: "" }] }))}>Add debt</AddButton>
          </Section>

          <Section title="Payslip" help="Upload a payslip PDF or photo. Read values are shown for you to check before they are used.">
            <PayslipUpload current={draft.document} onUse={usePayslip} onClear={() => change((d) => ({ ...d, document: null }))} />
          </Section>
        </form>

        <div className="lg:col-span-5">
          <div className="space-y-4 lg:sticky lg:top-6">
            <Tape result={result} role={role} serialText={serialText} problem={problem} />
            {blocking && (
              <ErrorText id="save-error">
                {errors.length === 1 ? "1 field needs fixing" : `${errors.length} fields need fixing`} before you can{" "}
                {role === "applicant" ? "submit" : "save"}.
              </ErrorText>
            )}
            <div className="no-print flex flex-wrap gap-3">
              <button type="submit" form="case-form" className="btn btn-primary" disabled={saving || !loaded}>
                {role === "applicant" ? <Send aria-hidden className="size-4" /> : <Save aria-hidden className="size-4" />}
                {saving ? "Saving…" : role === "applicant" ? "Submit application" : "Save review"}
              </button>
              {role === "underwriter" && caseId && (
                <Link href={`/underwriter/cases/${caseId}/report`} className="btn btn-quiet">
                  <FileText aria-hidden className="size-4" />
                  Open report
                </Link>
              )}
            </div>
            {saved && (
              <p role="status" className="flex items-center gap-2 text-sm text-ok">
                <Check aria-hidden className="size-4" /> Review saved as snapshot #{detail?.history.length}.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Phones: the total stays visible; the full tape sits below the form. */}
      <div className="no-print fixed inset-x-0 bottom-0 flex items-center justify-between gap-4 border-t border-rule bg-paper px-4 py-3 lg:hidden">
        <div>
          <p className="text-xs text-ink-2">Qualifying monthly income</p>
          <p className="figures text-lg font-bold">{rupees(result?.qualifyingMonthlyIncome ?? 0)}</p>
        </div>
        <a href="#tape" className="btn btn-quiet">
          View tape
        </a>
      </div>
    </main>
  );
}

function Section({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  return (
    <section className="sheet-section">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mb-4 mt-1 max-w-prose text-sm text-ink-2">{help}</p>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, path, error, className, children }: { label: string; path: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={path} className="mb-1 block text-xs font-semibold text-ink-2">
        {label}
      </label>
      {children}
      {error && <ErrorText id={`${path}-error`}>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1 flex gap-1.5 text-xs text-ribbon">
      <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
      {children}
    </p>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-quiet text-sm">
      <Plus aria-hidden className="size-4" />
      {children}
    </button>
  );
}

function RemoveButton({ label, onClick, className = "" }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`mt-5 inline-flex size-10 items-center justify-center rounded-md text-ink-3 hover:bg-ribbon-wash hover:text-ribbon ${className}`}
    >
      <Trash2 aria-hidden className="size-4" />
    </button>
  );
}

function CasePath({ status, reviews }: { status: "SUBMITTED" | "REVIEWED"; reviews: number }) {
  const steps = [
    { label: "Submitted", done: true },
    { label: reviews > 1 ? `Reviewed ×${reviews}` : "Reviewed", done: status === "REVIEWED" },
  ];
  return (
    <ol aria-label="Case progress" className="flex items-center gap-3 text-sm">
      {steps.map((s) => (
        <li key={s.label} className={`flex items-center gap-1.5 ${s.done ? "text-ok" : "text-ink-3"}`}>
          {s.done ? <Check aria-hidden className="size-4" /> : <CircleDashed aria-hidden className="size-4" />}
          {s.label}
        </li>
      ))}
    </ol>
  );
}
