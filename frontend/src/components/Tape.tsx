/**
 * The calculator tape: the results column of the workspace.
 *
 * Prints every income line with its working (formula) and the operator,
 * like a printing calculator, then the starred total (qualifying monthly
 * income). The underwriter's tape also prints DTI, the salary benchmark,
 * the payslip check and every flag with its reason.
 *
 * Receives the backend's result; computes nothing itself.
 */
import { Check, CircleAlert, Info } from "lucide-react";
import type { Result } from "@/lib/api";
import { INCOME_LABELS, FREQUENCY_LABELS, figure, percent, rupeesWhole } from "@/lib/format";

export function Tape({
  result,
  role,
  serialText,
  problem,
}: {
  result: Result | null;
  role: "applicant" | "underwriter";
  serialText: string;
  problem?: string | null;
}) {
  const hasLines = !!result && (result.incomeLines.length > 0 || result.variableIncome.length > 0);

  return (
    <section id="tape" aria-label="Calculation tape" className="tape">
      <div className="tape-paper">
        <div className="figures flex justify-between text-xs text-ink-3">
          <span>{serialText}</span>
          <span>{new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
        </div>

        {problem && (
          <p role="alert" className="mt-4 flex gap-2 text-sm text-ribbon">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {problem}
          </p>
        )}

        {!hasLines && !problem && (
          <p className="mt-6 text-sm text-ink-2">
            Enter an amount and how often it is paid. Each income line prints here with its working.
          </p>
        )}

        {result && hasLines && (
          <>
            <ol className="mt-4 space-y-3">
              {result.incomeLines.map((line, i) => (
                <TapeEntry
                  key={`income-${i}`}
                  caption={`${INCOME_LABELS[line.type]} · ${FREQUENCY_LABELS[line.frequency].split(" (")[0].toLowerCase()}`}
                  formula={line.formula}
                  value={line.monthly}
                  op={line.replacedByHistory ? "void" : "+"}
                  note={line.replacedByHistory ? "replaced by 2-year history below" : undefined}
                />
              ))}
              {result.variableIncome.map((v, i) => (
                <TapeEntry
                  key={`variable-${i}`}
                  caption={`${INCOME_LABELS[v.type]} · 2-year history${v.declining ? " · declining" : ""}`}
                  formula={v.formula}
                  value={v.qualifying}
                  op="+"
                  note={v.reason}
                  warn={v.declining}
                />
              ))}
            </ol>

            <div className="mt-4 border-t border-dashed border-ink-3 pt-3">
              <p className="text-sm font-semibold">Qualifying monthly income</p>
              <p className="figures flex items-baseline justify-end gap-3 text-3xl font-bold" data-testid="qualifying-total">
                {figure(result.qualifyingMonthlyIncome)}
                <span aria-hidden className="w-4 text-xl">
                  *
                </span>
              </p>
            </div>

            {(result.totalMonthlyDebt > 0 || role === "underwriter") && (
              <div className="mt-3 flex items-baseline justify-between text-sm">
                <span className="text-ink-2">Monthly debt payments</span>
                <span className="figures pr-7">{figure(result.totalMonthlyDebt)}</span>
              </div>
            )}

            {role === "underwriter" && <UnderwriterLines result={result} />}
          </>
        )}
      </div>
    </section>
  );
}

function TapeEntry({
  caption,
  formula,
  value,
  op,
  note,
  warn,
}: {
  caption: string;
  formula: string;
  value: number;
  op: "+" | "void";
  note?: string;
  warn?: boolean;
}) {
  const isVoid = op === "void";
  return (
    <li className="tape-entry">
      <p className="text-xs text-ink-2">{caption}</p>
      <div className="figures flex items-baseline justify-between gap-3">
        <span className="text-xs text-ink-3">{formula}</span>
        <span className={`flex items-baseline gap-3 ${isVoid ? "text-ink-3 line-through" : warn ? "text-ribbon" : ""}`}>
          {figure(value)}
          <span aria-hidden className="w-4 text-center">
            {isVoid ? "" : "+"}
          </span>
        </span>
      </div>
      {note && <p className={`mt-0.5 text-xs ${warn ? "text-ribbon" : "text-ink-3"}`}>{note}</p>}
    </li>
  );
}

function UnderwriterLines({ result }: { result: Result }) {
  const { dti, benchmark, document } = result;
  return (
    <div className="mt-4 space-y-4 border-t border-dashed border-ink-3 pt-3 text-sm">
      <div>
        <p className="font-semibold">Debt-to-income</p>
        {dti.dti === null ? (
          <p className="text-ribbon">Cannot be calculated with ₹0 income.</p>
        ) : (
          <p className="figures flex items-baseline justify-between gap-3">
            <span className="text-xs text-ink-3">{dti.formula}</span>
            <span className={dti.overLimit ? "font-bold text-ribbon" : "font-bold"} data-testid="dti">
              {percent(dti.dti)}
            </span>
          </p>
        )}
        <p className="text-xs text-ink-3">Limit 45%. A screening flag, not a decision.</p>
      </div>

      {benchmark?.row && (
        <div>
          <p className="font-semibold">
            Salary benchmark · {benchmark.row.occupation}, {benchmark.row.location}
          </p>
          <dl className="figures mt-1 grid grid-cols-2 gap-x-3 text-xs">
            <dt className="text-ink-3">10th percentile</dt>
            <dd className="text-right">{rupeesWhole(benchmark.row.p10)}</dd>
            <dt className="text-ink-3">Median</dt>
            <dd className="text-right">{rupeesWhole(benchmark.row.median)}</dd>
            <dt className="text-ink-3">90th percentile</dt>
            <dd className="text-right">{rupeesWhole(benchmark.row.p90)}</dd>
            <dt className="font-semibold">Applicant (annual base)</dt>
            <dd className="text-right font-semibold">{rupeesWhole(benchmark.annualBase)}</dd>
          </dl>
          <p className="mt-1 text-xs text-ink-3">
            {benchmark.row.sampleSize} salaries · {benchmark.row.source} ({benchmark.row.year})
          </p>
        </div>
      )}

      {document && (
        <div>
          <p className="font-semibold">Payslip check · {document.fileName}</p>
          {document.verification.formula && (
            <p className="figures flex justify-between gap-3 text-xs">
              <span className="text-ink-3">expected YTD {document.verification.formula}</span>
              <span>{document.verification.expected !== null && figure(document.verification.expected)}</span>
            </p>
          )}
        </div>
      )}

      <div>
        <p className="font-semibold">Checks</p>
        <ul className="mt-1 space-y-1.5" data-testid="flags">
          {result.flags.map((f, i) => (
            <li key={`${f.code}-${i}`} className={`flex gap-2 text-xs ${f.severity === "warning" ? "text-ribbon" : "text-ink-2"}`}>
              {f.severity === "warning" ? (
                <CircleAlert aria-label="Warning" className="mt-px size-3.5 shrink-0" />
              ) : (
                <Info aria-label="Note" className="mt-px size-3.5 shrink-0" />
              )}
              {f.message}
            </li>
          ))}
          {result.passed.map((p) => (
            <li key={p} className="flex gap-2 text-xs text-ok">
              <Check aria-label="Passed" className="mt-px size-3.5 shrink-0" />
              {p}
            </li>
          ))}
        </ul>
      </div>

      <p
        className={`border-t border-dashed border-ink-3 pt-3 font-semibold ${result.flags.some((f) => f.severity === "warning") ? "text-ribbon" : "text-ok"}`}
        data-testid="status"
      >
        {result.status}
      </p>
    </div>
  );
}
