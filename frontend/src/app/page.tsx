/**
 * Home: the two doors (applicant, underwriter) beside a printed example
 * of the working, so a first-time visitor sees what the tool does.
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Result } from "@/lib/api";
import { Tape } from "@/components/Tape";

// Illustration only: the brief's own example (₹60,000 monthly, ₹5,000 weekly, ₹1,20,000 yearly).
const example: Result = {
  incomeLines: [
    { type: "BASE", amount: 60000, frequency: "MONTHLY", hoursPerWeek: null, monthly: 60000, formula: "60,000 (already monthly)", replacedByHistory: false },
    { type: "OVERTIME", amount: 5000, frequency: "WEEKLY", hoursPerWeek: null, monthly: 21666.666666666668, formula: "5,000 × 52 ÷ 12", replacedByHistory: false },
    { type: "BONUS", amount: 120000, frequency: "ANNUAL", hoursPerWeek: null, monthly: 10000, formula: "1,20,000 ÷ 12", replacedByHistory: false },
  ],
  variableIncome: [],
  qualifyingMonthlyIncome: 91666.66666666667,
  totalMonthlyDebt: 0,
  dti: { totalDebt: 0, income: 91666.66666666667, dti: 0, overLimit: false, formula: null },
  benchmark: null,
  document: null,
  flags: [],
  passed: [],
  status: "",
};

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <h1 className="max-w-[18ch] text-4xl font-bold leading-tight sm:text-5xl">Qualifying income, with the working shown.</h1>
          <p className="mt-5 max-w-prose text-lg text-ink-2">
            Every income source becomes a monthly figure with its formula. Two-year history, debt-to-income and a salary
            benchmark follow, and every flag says why.
          </p>
          <ul className="mt-10 divide-y divide-rule border-y border-rule">
            <Door href="/apply" title="Apply for a loan" text="Enter income, history, debts and a payslip. Watch each figure print." />
            <Door href="/underwriter" title="Underwriter console" text="Review submitted applications, their flags and reports." />
          </ul>
        </div>
        <div className="lg:col-span-5">
          <Tape result={example} role="applicant" serialText="Example" />
        </div>
      </div>
    </main>
  );
}

function Door({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <li>
      <Link href={href} className="group flex items-center justify-between gap-6 py-6">
        <span>
          <span className="block text-xl font-bold">{title}</span>
          <span className="mt-1 block text-ink-2">{text}</span>
        </span>
        <ArrowRight aria-hidden className="size-6 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" />
      </Link>
    </li>
  );
}
