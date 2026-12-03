/**
 * Talking to the NestJS API, plus the shapes it returns.
 * The result types mirror backend/src/calc/qualify.ts; the backend computes
 * every number, the frontend only displays them.
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export type IncomeType = "BASE" | "OVERTIME" | "BONUS" | "COMMISSION" | "RENTAL" | "OTHER";
export type Frequency = "HOURLY" | "WEEKLY" | "BIWEEKLY" | "SEMIMONTHLY" | "MONTHLY" | "ANNUAL";
export type VariableType = "OVERTIME" | "BONUS" | "COMMISSION";

export interface FieldError {
  path: string;
  message: string;
}

export interface Flag {
  code: string;
  severity: "warning" | "info";
  module: string;
  message: string;
}

export interface IncomeLine {
  type: IncomeType;
  amount: number;
  frequency: Frequency;
  hoursPerWeek: number | null;
  monthly: number;
  formula: string;
  replacedByHistory: boolean;
}

export interface VariableResult {
  type: VariableType;
  previousYear: number;
  recentYear: number;
  average24: number;
  qualifying: number;
  declining: boolean;
  formula: string;
  reason: string;
}

export interface BenchmarkRow {
  occupation: string;
  location: string;
  p10: number;
  median: number;
  p90: number;
  sampleSize: number;
  source: string;
  year: number;
}

export interface Verification {
  status: "MATCH" | "MISMATCH" | "UNVERIFIABLE";
  expected: number | null;
  actual: number | null;
  difference: number | null;
  differencePct: number | null;
  formula: string | null;
  message: string;
}

export interface Result {
  incomeLines: IncomeLine[];
  variableIncome: VariableResult[];
  qualifyingMonthlyIncome: number;
  totalMonthlyDebt: number;
  dti: { totalDebt: number; income: number; dti: number | null; overLimit: boolean; formula: string | null };
  benchmark: {
    annualBase: number;
    row: BenchmarkRow | null;
    note: string | null;
    belowP10: boolean;
    aboveP90: boolean;
    aboveTwiceMedian: boolean;
  } | null;
  document: { fileName: string; verification: Verification } | null;
  flags: Flag[];
  passed: string[];
  status: string;
}

export interface PayslipFields {
  fileName: string;
  employeeName: string | null;
  payFrequency: Frequency | null;
  grossPay: number | null;
  ytdGross: number | null;
  periodsCompleted: number | null;
}

export interface CaseInput {
  applicant: { name: string; occupation: string; location: string; employmentType: string };
  incomeItems: { type: IncomeType; amount: number; frequency: Frequency; hoursPerWeek?: number | null }[];
  variableIncome: { type: VariableType; previousYear: number; recentYear: number }[];
  debts: { label: string; monthlyPayment: number }[];
  document: PayslipFields | null;
}

export interface Applicant {
  id: string;
  appNumber: number;
  name: string;
  occupation: string;
  location: string;
  employmentType: string;
  status: "SUBMITTED" | "REVIEWED";
  createdAt: string;
  updatedAt: string;
}

export interface CaseSummary extends Applicant {
  qualifyingMonthlyIncome: number | null;
  dti: number | null;
  warnings: number;
}

export interface CaseDetail {
  applicant: Applicant;
  input: CaseInput;
  result: Result;
  history: {
    id: string;
    author: "APPLICANT" | "UNDERWRITER";
    createdAt: string;
    qualifyingMonthlyIncome: number;
    dti: number | null;
    warnings: number;
  }[];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: { message?: string; errors?: FieldError[] } | null,
  ) {
    super(body?.message ?? `Request failed (${status})`);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: isForm ? init?.headers : { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}
