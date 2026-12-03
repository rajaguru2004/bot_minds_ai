/**
 * Display helpers: Indian rupee formatting and human labels.
 * Rounding happens only here, on screen; the backend keeps full precision.
 */
import type { Frequency, IncomeType, VariableType } from "./api";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plain = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const rupees = (x: number) => inr.format(x); // ₹91,666.67
export const figure = (x: number) => plain.format(x); // 91,666.67 (tape figures)
export const rupeesWhole = (x: number) => `₹${whole.format(x)}`; // ₹6,00,000
export const percent = (x: number) => `${x.toFixed(1)}%`;
export const serial = (appNumber: number) => `APP-${1000 + appNumber}`;
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const INCOME_LABELS: Record<IncomeType, string> = {
  BASE: "Base salary",
  OVERTIME: "Overtime",
  BONUS: "Bonus",
  COMMISSION: "Commission",
  RENTAL: "Rental income",
  OTHER: "Other income",
};

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  HOURLY: "Hourly",
  WEEKLY: "Weekly",
  BIWEEKLY: "Bi-weekly (every 2 weeks)",
  SEMIMONTHLY: "Semi-monthly (twice a month)",
  MONTHLY: "Monthly",
  ANNUAL: "Annual",
};

export const VARIABLE_TYPES: VariableType[] = ["OVERTIME", "BONUS", "COMMISSION"];

export const EMPLOYMENT_LABELS: Record<string, string> = {
  SALARIED: "Salaried",
  HOURLY: "Hourly / shift worker",
  SELF_EMPLOYED: "Self-employed",
};
