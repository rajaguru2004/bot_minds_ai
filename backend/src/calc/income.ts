/**
 * Monthly income conversion (Module 3, the heart of the calculator).
 *
 * Turns one income item (amount + how often it is paid) into a monthly
 * amount, and returns the formula so the underwriter can see the working.
 *
 * Receives: { amount, frequency, hoursPerWeek? }
 * Returns:  { monthly, formula }. `monthly` is NOT rounded; only the screen rounds.
 * Used by:  qualify.ts
 */
import { n } from './format';
import type { IncomeItemInput } from '../schemas';

export function toMonthly(item: Pick<IncomeItemInput, 'amount' | 'frequency' | 'hoursPerWeek'>): {
  monthly: number;
  formula: string;
} {
  const a = item.amount;

  switch (item.frequency) {
    case 'HOURLY': {
      // Never treat missing hours as 0. Validation stops this earlier; this guards direct callers.
      if (item.hoursPerWeek == null) throw new Error('Hours per week is required for hourly pay');
      // rate × hours a week × 52 weeks ÷ 12 months: ₹500 × 40 × 52 ÷ 12 = ₹86,666.67
      return { monthly: (a * item.hoursPerWeek * 52) / 12, formula: `${n(a)} × ${n(item.hoursPerWeek)} × 52 ÷ 12` };
    }
    case 'WEEKLY':
      // 52 weeks a year: ₹5,000 × 52 ÷ 12 = ₹21,666.67
      return { monthly: (a * 52) / 12, formula: `${n(a)} × 52 ÷ 12` };
    case 'BIWEEKLY':
      // Every two weeks = 26 pays a year: ₹5,000 × 26 ÷ 12 = ₹10,833.33
      return { monthly: (a * 26) / 12, formula: `${n(a)} × 26 ÷ 12` };
    case 'SEMIMONTHLY':
      // Twice a month = 24 pays a year: ₹30,000 × 2 = ₹60,000
      return { monthly: a * 2, formula: `${n(a)} × 2` };
    case 'MONTHLY':
      return { monthly: a, formula: `${n(a)} (already monthly)` };
    case 'ANNUAL':
      // ₹1,20,000 ÷ 12 = ₹10,000
      return { monthly: a / 12, formula: `${n(a)} ÷ 12` };
  }
}
