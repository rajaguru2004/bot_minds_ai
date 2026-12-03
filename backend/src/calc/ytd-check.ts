/**
 * Payslip year-to-date (YTD) cross-check.
 *
 * A payslip states this period's gross pay, how many pay periods have been paid so far in the
 * financial year, and the year-to-date gross. With steady pay, YTD gross ≈ gross × periods.
 *
 * Receives: { grossPay, periodsCompleted, ytdGross } from the payslip; any of them may be null.
 * Returns:  { status: MATCH | MISMATCH | UNVERIFIABLE, expected, actual, difference, differencePct,
 *             formula, message }. A mismatch asks for human review; it is never a verdict.
 * Used by:  documents/documents.controller.ts (straight after OCR) and qualify.ts (with the values
 *           the user confirmed).
 */
import { n, pct, rupees } from './format';

/** Largest allowed gap between the stated YTD and gross × periods, as a share of gross × periods: 5%. */
export const YTD_TOLERANCE = 0.05;

export interface YtdVerification {
  status: 'MATCH' | 'MISMATCH' | 'UNVERIFIABLE';
  expected: number | null; // gross × periods
  actual: number | null; // YTD gross stated on the payslip
  difference: number | null; // actual − expected (negative = less than expected)
  differencePct: number | null; // difference as a % of expected, full precision
  formula: string | null; // e.g. "85,000 × 6"
  message: string;
}

const unverifiable = (message: string): YtdVerification => ({
  status: 'UNVERIFIABLE',
  expected: null,
  actual: null,
  difference: null,
  differencePct: null,
  formula: null,
  message,
});

export function verifyYtd({
  grossPay,
  periodsCompleted,
  ytdGross,
}: {
  grossPay: number | null;
  periodsCompleted: number | null;
  ytdGross: number | null;
}): YtdVerification {
  if (grossPay == null || periodsCompleted == null || ytdGross == null) {
    const missing = [
      grossPay == null && 'gross pay',
      periodsCompleted == null && 'pay periods completed',
      ytdGross == null && 'YTD gross',
    ].filter(Boolean);
    return unverifiable(
      `Cannot verify the year-to-date figure: ${missing.join(', ')} not found. Enter the missing value to run the check.`,
    );
  }
  // Guard before dividing: a zero expected total has no meaningful percentage.
  if (grossPay <= 0 || periodsCompleted <= 0) {
    return unverifiable('Cannot verify the year-to-date figure: gross pay and pay periods must both be above zero.');
  }

  // Match:    85,000 × 6 = 5,10,000 expected; stated YTD 5,10,000 → difference 0 (0.0%) → MATCH.
  // Mismatch: stated YTD 4,20,000 → 4,20,000 − 5,10,000 = −90,000; −90,000 ÷ 5,10,000 = −17.6%,
  //           beyond ±5% → MISMATCH.
  const expected = grossPay * periodsCompleted;
  const difference = ytdGross - expected;
  const differencePct = (difference / expected) * 100;
  const formula = `${n(grossPay)} × ${n(periodsCompleted)}`;
  const numbers = { expected, actual: ytdGross, difference, differencePct, formula };
  const gap = `${rupees(Math.abs(difference))} (${pct(Math.abs(differencePct))})`;
  const tolerance = `${YTD_TOLERANCE * 100}%`;

  if (Math.abs(difference) / expected <= YTD_TOLERANCE) {
    return {
      status: 'MATCH',
      ...numbers,
      message: `YTD gross ${rupees(ytdGross)} matches the expected ${formula} = ${rupees(expected)}: a difference of ${gap}, within the ${tolerance} tolerance.`,
    };
  }
  return {
    status: 'MISMATCH',
    ...numbers,
    message:
      `YTD gross ${rupees(ytdGross)} is ${gap} ${difference < 0 ? 'below' : 'above'} the expected ` +
      `${formula} = ${rupees(expected)}, more than the ${tolerance} tolerance. Needs human review. ` +
      'Common harmless causes: a mid-year raise, a bonus or arrears included in YTD, a partial first month, ' +
      'or periods counted across the April–March financial year boundary.',
  };
}
