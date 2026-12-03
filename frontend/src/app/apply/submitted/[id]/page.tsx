"use client";
/** Shown after the applicant submits: the application number and what happens next. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check } from "lucide-react";
import { api, type CaseDetail } from "@/lib/api";
import { dateTime, rupees, serial } from "@/lib/format";

export default function SubmittedPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    api<CaseDetail>(`/applications/${id}`).then(setDetail).catch(() => setProblem(true));
  }, [id]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      {problem && <p className="text-ribbon">This application could not be loaded.</p>}
      {detail && (
        <>
          <p className="flex items-center gap-2 font-semibold text-ok">
            <Check aria-hidden className="size-5" /> Application submitted
          </p>
          <h1 className="figures mt-3 text-4xl font-bold" data-testid="serial">
            {serial(detail.applicant.appNumber)}
          </h1>
          <p className="mt-4 max-w-prose text-ink-2">
            Thank you, {detail.applicant.name}. An underwriter will check the figures and flags. Keep this number for reference.
          </p>
          <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-rule py-4">
            <dt className="text-ink-2">Qualifying monthly income</dt>
            <dd className="figures text-right font-bold">{rupees(detail.result.qualifyingMonthlyIncome)}</dd>
            <dt className="text-ink-2">Monthly debt payments</dt>
            <dd className="figures text-right">{rupees(detail.result.totalMonthlyDebt)}</dd>
            <dt className="text-ink-2">Submitted</dt>
            <dd className="text-right">{dateTime(detail.applicant.createdAt)}</dd>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/apply" className="btn btn-quiet">
              Start another application
            </Link>
            <Link href="/underwriter" className="btn btn-quiet">
              Underwriter console
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
