/**
 * Debt-to-income ratio (Module 5).
 *
 * DTI = total monthly debt payments ÷ qualifying monthly income × 100.
 * Example: ₹25,000 ÷ ₹1,00,000 × 100 = 25%, within the 45% limit.
 * Above 45% is flagged for the underwriter: a screening flag, not a rejection.
 * With ₹0 income we never divide: DTI is null and qualify.ts raises a flag.
 *
 * Receives: total monthly debt, qualifying monthly income.
 * Returns:  { totalDebt, income, dti (percent or null), overLimit, formula }
 * Used by:  qualify.ts
 */
import { n } from './format';

export const DTI_LIMIT = 45;

export interface DtiResult {
  totalDebt: number;
  income: number;
  dti: number | null;
  overLimit: boolean;
  formula: string | null;
}

export function calculateDti(totalDebt: number, income: number): DtiResult {
  if (income <= 0) return { totalDebt, income, dti: null, overLimit: false, formula: null };

  const dti = (totalDebt / income) * 100;
  return { totalDebt, income, dti, overLimit: dti > DTI_LIMIT, formula: `${n(totalDebt)} ÷ ${n(income)} × 100` };
}
