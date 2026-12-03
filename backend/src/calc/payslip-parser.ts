/**
 * Payslip parser: finds the values the YTD check needs in a payslip's OCR text.
 *
 * Receives: the payslip's text lines, top to bottom, as the OCR service returns them, e.g.
 *           ["Employee Name: Priya Raman", "Pay Frequency: Monthly", "Gross Pay: 85,000.00", ...].
 * Returns:  { employeeName, payFrequency, grossPay, ytdGross, periodsCompleted }. A value is null
 *           when no line carries it. These are suggestions for the user to review, never trusted as-is.
 * Used by:  documents/documents.controller.ts (POST /api/documents/extract).
 *
 * Rules: each value is taken from the first line whose label matches, and amounts are the LAST
 * number on that line, so the "2026-27" in "YTD Gross (FY 2026-27): ₹5,10,000.00" is skipped.
 * shortcut: one label and its value must share a line; a two-column row such as
 * "Gross Earnings 85,000 Total Deductions 11,800" reads 11,800. Upgrade to column-aware
 * parsing if real payslips with that layout show up.
 */
import type { Frequency } from '../schemas';

export type { Frequency };

export interface ExtractedPayslip {
  employeeName: string | null;
  payFrequency: Frequency | null;
  grossPay: number | null;
  ytdGross: number | null;
  periodsCompleted: number | null;
}

// Checked in this order, so "Bi-Weekly" is not read as WEEKLY nor "Semi-Monthly" as MONTHLY.
const FREQUENCY_WORDS: [RegExp, Frequency][] = [
  [/bi\s*-?\s*weekly|fortnight/i, 'BIWEEKLY'],
  [/semi\s*-?\s*monthly|twice\s+a\s+month/i, 'SEMIMONTHLY'],
  [/hourly/i, 'HOURLY'],
  [/weekly/i, 'WEEKLY'],
  [/monthly/i, 'MONTHLY'],
  [/annual|yearly/i, 'ANNUAL'],
];

/**
 * The last number in a line, in rupees. Only digits are read, so any currency mark is ignored:
 * "₹5,10,000.00", "Rs. 5,10,000", "INR 510000" and OCR's misreads of ₹ (dropped, or read as a
 * letter: "Z5,10,000.00") all give 510000. Commas are grouping only, Indian or not:
 * "5,10,000" = "510,000" = "5,10000" = 510000.
 * A financial-year range is removed first, so "YTD Gross (FY 2026-27):" with no amount gives null, not 27.
 */
function lastNumber(line: string): number | null {
  const numbers = line.replace(/(?:19|20)\d{2}\s*[-–]\s*\d{2,4}/g, ' ').match(/\d[\d,]*(?:\.\d+)?/g);
  return numbers ? Number(numbers[numbers.length - 1].replace(/,/g, '')) : null;
}

function frequencyIn(line: string): Frequency | null {
  return FREQUENCY_WORDS.find(([words]) => words.test(line))?.[1] ?? null;
}

export function parsePayslip(lines: string[]): ExtractedPayslip {
  const found: ExtractedPayslip = {
    employeeName: null,
    payFrequency: null,
    grossPay: null,
    ytdGross: null,
    periodsCompleted: null,
  };

  for (const line of lines) {
    // OCR sometimes reads the "o" in Gross as a zero ("YTDGr0ss"), so both spellings count.
    const isGross = /gr[o0]ss/i.test(line);

    // YTD is checked before plain gross: "YTD Gross: 5,10,000" is the year so far, not this month's pay.
    // `??=` keeps the first value found.
    if (isGross && /ytd|year\s*-?\s*to\s*-?\s*date/i.test(line)) {
      found.ytdGross ??= lastNumber(line);
    } else if (isGross) {
      found.grossPay ??= lastNumber(line);
    } else if (/periods?\s*completed/i.test(line)) {
      found.periodsCompleted ??= lastNumber(line);
    } else if (/frequency/i.test(line)) {
      found.payFrequency ??= frequencyIn(line);
    } else if (/employee\s*name/i.test(line)) {
      // "Employee Name: Priya Raman." → "Priya Raman" (OCR adds stray end punctuation).
      const name = line.replace(/^.*employee\s*name\s*[:-]?\s*/i, '').replace(/[\s.,;:]+$/, '');
      found.employeeName ??= name || null;
    }
  }
  return found;
}
