/**
 * Variable income averaging (Module 4).
 *
 * Overtime, bonus and commission change from year to year, so we use two
 * years of history instead of a single pay amount.
 *   Normal rule:    (previous year + most recent year) ÷ 24 months
 *   Declining rule: if the most recent year is LOWER, use only that year ÷ 12,
 *                   because the bank should not assume the higher old figure returns.
 * Example: commission ₹2,40,000 then ₹1,80,000 is declining, so
 *          1,80,000 ÷ 12 = ₹15,000 a month (the 24-month average would be ₹17,500).
 *
 * Receives: { type, previousYear, recentYear }
 * Returns:  both years, the 24-month average, the qualifying monthly amount,
 *           whether it is declining, the formula and the reason.
 * Used by:  qualify.ts
 */
import { n, rupees } from './format';
import type { VariableIncomeInput } from '../schemas';

export interface VariableIncomeResult extends VariableIncomeInput {
  average24: number;
  qualifying: number;
  declining: boolean;
  formula: string;
  reason: string;
}

export function qualifyVariableIncome(v: VariableIncomeInput): VariableIncomeResult {
  const average24 = (v.previousYear + v.recentYear) / 24;
  const declining = v.recentYear < v.previousYear;

  if (declining) {
    return {
      ...v,
      average24,
      declining,
      qualifying: v.recentYear / 12,
      formula: `${n(v.recentYear)} ÷ 12`,
      reason: `Fell from ${rupees(v.previousYear)} to ${rupees(v.recentYear)}, so only the most recent year counts.`,
    };
  }
  return {
    ...v,
    average24,
    declining,
    qualifying: average24,
    formula: `(${n(v.previousYear)} + ${n(v.recentYear)}) ÷ 24`,
    reason: 'Steady or rising, so the 24-month average is used.',
  };
}
