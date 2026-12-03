"use client";
/** Underwriter queue: every application, newest first, with its key numbers. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CircleAlert, CircleDashed } from "lucide-react";
import { api, type CaseSummary } from "@/lib/api";
import { dateTime, percent, rupees, serial } from "@/lib/format";

export default function UnderwriterQueue() {
  const [rows, setRows] = useState<CaseSummary[] | null>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    api<CaseSummary[]>("/applications").then(setRows).catch(() => setProblem(true));
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">Applications</h1>
      <p className="mt-1 text-sm text-ink-2">Newest first. Open one to check its working, flags and report.</p>

      {problem && <p className="mt-6 text-ribbon">Cannot reach the API on port 4000. Is the backend running?</p>}

      {!rows && !problem && (
        <div aria-hidden className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-md bg-desk-raised" />
          ))}
        </div>
      )}

      {rows?.length === 0 && (
        <div className="mt-8 max-w-prose border-y border-rule py-8">
          <p className="font-semibold">No applications yet.</p>
          <p className="mt-1 text-ink-2">Applications appear here as soon as someone submits the applicant form.</p>
          <Link href="/apply" className="btn btn-quiet mt-4">
            Open the applicant form
          </Link>
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-md border border-rule bg-paper">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-rule text-xs text-ink-2">
              <tr>
                <th className="px-4 py-3 font-semibold">Application</th>
                <th className="px-4 py-3 font-semibold">Occupation · city</th>
                <th className="px-4 py-3 text-right font-semibold">Qualifying / month</th>
                <th className="px-4 py-3 text-right font-semibold">DTI</th>
                <th className="px-4 py-3 font-semibold">Checks</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-rule">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-desk-raised">
                  <td className="px-4 py-3">
                    <Link href={`/underwriter/cases/${r.id}`} className="font-semibold underline-offset-4 hover:underline">
                      <span className="figures">{serial(r.appNumber)}</span> · {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-2">
                    {r.occupation} · {r.location}
                  </td>
                  <td className="figures px-4 py-3 text-right">{r.qualifyingMonthlyIncome === null ? "–" : rupees(r.qualifyingMonthlyIncome)}</td>
                  <td className={`figures px-4 py-3 text-right ${r.dti !== null && r.dti > 45 ? "font-bold text-ribbon" : ""}`}>
                    {r.dti === null ? "–" : percent(r.dti)}
                  </td>
                  <td className="px-4 py-3">
                    {r.warnings === 0 ? (
                      <span className="flex items-center gap-1.5 text-ok">
                        <Check aria-hidden className="size-4" /> Clear
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-ribbon">
                        <CircleAlert aria-hidden className="size-4" /> {r.warnings} {r.warnings === 1 ? "flag" : "flags"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "REVIEWED" ? (
                      <span className="flex items-center gap-1.5">
                        <Check aria-hidden className="size-4" /> Reviewed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-ink-2">
                        <CircleDashed aria-hidden className="size-4" /> Submitted
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-2">{dateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
