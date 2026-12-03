"use client";
/**
 * Underwriter report (Module 9): the tape torn off as a one-minute summary.
 * Top: status, qualifying income, debt, DTI and benchmark at a glance.
 * Below: the full working, observations and the audit trail of every save.
 * "Download PDF" uses the browser's print-to-PDF with a print stylesheet.
 */
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, CircleAlert, Info, Printer } from "lucide-react";
import { api, type CaseDetail, type Result } from "@/lib/api";
import { EMPLOYMENT_LABELS, FREQUENCY_LABELS, INCOME_LABELS, dateTime, figure, percent, rupees, rupeesWhole, serial } from "@/lib/format";

function benchmarkLabel(b: Result["benchmark"]) {
  if (!b) return "Not compared";
  if (!b.row) return "No data";
  if (b.belowP10) return "Below 10th percentile";
  if (b.aboveP90) return "Above 90th percentile";
  if (b.aboveTwiceMedian) return "Over 2 × median";
  return "Within range";
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    api<CaseDetail>(`/applications/${id}`).then(setDetail).catch(() => setProblem(true));
  }, [id]);

  if (problem) return <main className="mx-auto max-w-3xl px-4 py-12 text-ribbon">This report could not be loaded.</main>;
  if (!detail) return <main className="mx-auto max-w-3xl px-4 py-12 text-ink-2">Loading report…</main>;

  const { applicant, result, input, history } = detail;
  const warnings = result.flags.filter((f) => f.severity === "warning");

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/underwriter/cases/${id}`} className="btn btn-quiet">
          <ArrowLeft aria-hidden className="size-4" /> Back to case
        </Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Printer aria-hidden className="size-4" /> Download PDF
        </button>
      </div>

      <article className="tape">
        <div className="tape-paper space-y-8 px-5 py-10 sm:px-10">
          <header>
            <p className="figures text-xs text-ink-3">
              {serial(applicant.appNumber)} · {dateTime(history[0].createdAt)}
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Income qualification report</h1>
            <p className="mt-1 text-ink-2">
              {applicant.name} · {applicant.occupation}, {applicant.location} · {EMPLOYMENT_LABELS[applicant.employmentType] ?? applicant.employmentType}
            </p>
            <p className={`mt-4 flex items-center gap-2 font-semibold ${warnings.length ? "text-ribbon" : "text-ok"}`} data-testid="report-status">
              {warnings.length ? <CircleAlert aria-hidden className="size-5" /> : <Check aria-hidden className="size-5" />}
              {result.status}
            </p>
          </header>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-dashed border-ink-3 py-5 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-4">
              <dt className="text-sm text-ink-2">Qualifying monthly income</dt>
              <dd className="figures text-4xl font-bold" data-testid="report-total">
                {rupees(result.qualifyingMonthlyIncome)}
              </dd>
            </div>
            <Fact label="Monthly debt" value={rupees(result.totalMonthlyDebt)} />
            <Fact
              label="DTI (limit 45%)"
              value={result.dti.dti === null ? "n/a" : percent(result.dti.dti)}
              alert={result.dti.dti === null || result.dti.overLimit}
            />
            <Fact
              label="Salary benchmark"
              value={benchmarkLabel(result.benchmark)}
              alert={!!result.benchmark && (result.benchmark.belowP10 || result.benchmark.aboveP90 || result.benchmark.aboveTwiceMedian)}
            />
            <Fact label="Flags" value={String(warnings.length)} alert={warnings.length > 0} />
          </dl>

          <Block title="Observations">
            <ul className="space-y-2" data-testid="observations">
              {result.flags.map((f, i) => (
                <li key={`${f.code}-${i}`} className={`flex gap-2 ${f.severity === "warning" ? "text-ribbon" : "text-ink-2"}`}>
                  {f.severity === "warning" ? (
                    <CircleAlert aria-label="Warning" className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <Info aria-label="Note" className="mt-0.5 size-4 shrink-0" />
                  )}
                  {f.message}
                </li>
              ))}
              {result.passed.map((p) => (
                <li key={p} className="flex gap-2 text-ok">
                  <Check aria-label="Passed" className="mt-0.5 size-4 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </Block>

          <Block title="Income working">
            <Table head={["Source", "Paid", "Working", "Monthly"]}>
              {result.incomeLines.map((l, i) => (
                <tr key={i} className={l.replacedByHistory ? "text-ink-3" : ""}>
                  <td className="py-2 pr-3">
                    {INCOME_LABELS[l.type]}
                    {l.replacedByHistory && <span className="block text-xs">replaced by 2-year history</span>}
                  </td>
                  <td className="py-2 pr-3">{FREQUENCY_LABELS[l.frequency].split(" (")[0]}</td>
                  <td className="figures py-2 pr-3 text-xs">{l.formula}</td>
                  <td className={`figures py-2 text-right ${l.replacedByHistory ? "line-through" : ""}`}>{figure(l.monthly)}</td>
                </tr>
              ))}
              {result.variableIncome.map((v, i) => (
                <tr key={`v${i}`}>
                  <td className="py-2 pr-3">{INCOME_LABELS[v.type]}</td>
                  <td className="py-2 pr-3">2-year history</td>
                  <td className="figures py-2 pr-3 text-xs">{v.formula}</td>
                  <td className={`figures py-2 text-right ${v.declining ? "text-ribbon" : ""}`}>{figure(v.qualifying)}</td>
                </tr>
              ))}
              <tr className="border-t border-dashed border-ink-3 font-bold">
                <td className="py-2" colSpan={3}>
                  Qualifying monthly income
                </td>
                <td className="figures py-2 text-right">{figure(result.qualifyingMonthlyIncome)}</td>
              </tr>
            </Table>
          </Block>

          {result.variableIncome.length > 0 && (
            <Block title="Two-year history">
              <Table head={["Type", "Previous", "Recent", "24-month avg", "Used / month"]}>
                {result.variableIncome.map((v, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-3">
                      {INCOME_LABELS[v.type]}
                      <span className={`block text-xs ${v.declining ? "text-ribbon" : "text-ink-3"}`}>{v.reason}</span>
                    </td>
                    <td className="figures py-2 pr-3 text-right">{rupeesWhole(v.previousYear)}</td>
                    <td className="figures py-2 pr-3 text-right">{rupeesWhole(v.recentYear)}</td>
                    <td className="figures py-2 pr-3 text-right">{figure(v.average24)}</td>
                    <td className="figures py-2 text-right font-semibold">{figure(v.qualifying)}</td>
                  </tr>
                ))}
              </Table>
            </Block>
          )}

          <Block title="Debts">
            {input.debts.length === 0 ? (
              <p className="text-ink-2">No monthly debts declared.</p>
            ) : (
              <Table head={["Debt", "Monthly"]}>
                {input.debts.map((d, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-3">{d.label}</td>
                    <td className="figures py-2 text-right">{figure(d.monthlyPayment)}</td>
                  </tr>
                ))}
                <tr className="border-t border-dashed border-ink-3 font-bold">
                  <td className="py-2">Total</td>
                  <td className="figures py-2 text-right">{figure(result.totalMonthlyDebt)}</td>
                </tr>
              </Table>
            )}
            {result.dti.formula && result.dti.dti !== null && (
              <p className="figures mt-2 text-xs text-ink-2">
                DTI = {result.dti.formula} = {percent(result.dti.dti)}
              </p>
            )}
          </Block>

          {result.benchmark?.row && (
            <Block title="Salary benchmark">
              <Table head={["10th percentile", "Median", "90th percentile", "Applicant (annual base)"]}>
                <tr>
                  <td className="figures py-2 pr-3">{rupeesWhole(result.benchmark.row.p10)}</td>
                  <td className="figures py-2 pr-3">{rupeesWhole(result.benchmark.row.median)}</td>
                  <td className="figures py-2 pr-3">{rupeesWhole(result.benchmark.row.p90)}</td>
                  <td className="figures py-2 font-semibold">{rupeesWhole(result.benchmark.annualBase)}</td>
                </tr>
              </Table>
              <p className="mt-2 text-xs text-ink-2">
                {result.benchmark.row.occupation}, {result.benchmark.row.location} · {result.benchmark.row.sampleSize} salaries ·{" "}
                {result.benchmark.row.source} ({result.benchmark.row.year})
              </p>
            </Block>
          )}

          {result.document && (
            <Block title="Payslip check">
              <p className="text-ink-2">{result.document.fileName}</p>
              {result.document.verification.formula && result.document.verification.expected !== null && (
                <p className="figures mt-1 text-sm">
                  Expected YTD {result.document.verification.formula} = {figure(result.document.verification.expected)} · on payslip{" "}
                  {result.document.verification.actual !== null && figure(result.document.verification.actual)}
                </p>
              )}
              <p className={`mt-1 text-sm ${result.document.verification.status === "MATCH" ? "text-ok" : "text-ribbon"}`}>
                {result.document.verification.message}
              </p>
            </Block>
          )}

          <Block title="Audit trail">
            <Table head={["No.", "Saved", "By", "Qualifying / month", "DTI", "Flags"]}>
              {history.map((h, i) => (
                <tr key={h.id}>
                  <td className="figures py-2 pr-3">#{history.length - i}</td>
                  <td className="py-2 pr-3">{dateTime(h.createdAt)}</td>
                  <td className="py-2 pr-3">{h.author === "APPLICANT" ? "Applicant" : "Underwriter"}</td>
                  <td className="figures py-2 pr-3 text-right">{figure(h.qualifyingMonthlyIncome)}</td>
                  <td className="figures py-2 pr-3 text-right">{h.dti === null ? "n/a" : percent(h.dti)}</td>
                  <td className="figures py-2 text-right">{h.warnings}</td>
                </tr>
              ))}
            </Table>
          </Block>

          <p className="border-t border-dashed border-ink-3 pt-4 text-xs text-ink-3">
            Screening aid for an underwriter, not a loan decision. Figures are rounded for display; calculations keep full precision.
          </p>
        </div>
      </article>
    </main>
  );
}

function Fact({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className={`figures text-lg font-bold ${alert ? "text-ribbon" : ""}`}>{value}</dd>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-ink-2">
          <tr className="border-b border-paper-rule">
            {head.map((h, i) => (
              <th key={h} className={`pb-1 pr-3 font-semibold ${i === head.length - 1 ? "pr-0 text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-paper-rule">{children}</tbody>
      </table>
    </div>
  );
}
