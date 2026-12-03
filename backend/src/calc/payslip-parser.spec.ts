/**
 * Tests for payslip-parser.ts. The fixtures are the OCR service's real output for
 * samples/payslip-match.pdf and samples/payslip-mismatch.pdf (synthetic payslips).
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { parsePayslip } from './payslip-parser';

const ocrLines = (name: string): string[] =>
  (JSON.parse(readFileSync(join(__dirname, '__fixtures__', name), 'utf8')) as { lines: { text: string }[] }).lines.map(
    (line) => line.text,
  );

describe('parsePayslip', () => {
  it('reads every field from the real OCR output of the matching payslip', () => {
    expect(parsePayslip(ocrLines('payslip-match.ocr.json'))).toEqual({
      employeeName: 'Priya Raman', // OCR read "Priya Raman." with a stray full stop
      payFrequency: 'MONTHLY',
      grossPay: 85000,
      ytdGross: 510000, // "YTD Gross (FY 2026-27): 5,10,000.00": the year range is not the amount
      periodsCompleted: 6,
    });
  });

  it('reads the lower YTD from the real OCR output of the mismatch payslip', () => {
    const fields = parsePayslip(ocrLines('payslip-mismatch.ocr.json'));
    expect(fields.ytdGross).toBe(420000);
    expect(fields.grossPay).toBe(85000);
  });

  it('copes with the squashed text OCR produced from a JPEG of the same payslip', () => {
    const fields = parsePayslip([
      'Employee Name:Priya Raman',
      'Pay Frequency:Monthly',
      'Gross Pay:85,000.00',
      'YTDGr0ssFY2026-27):5,10000.00', // no spaces, "o" read as zero, one comma lost
      'Pay Periods Completed:6',
    ]);
    expect(fields).toEqual({
      employeeName: 'Priya Raman',
      payFrequency: 'MONTHLY',
      grossPay: 85000,
      ytdGross: 510000,
      periodsCompleted: 6,
    });
  });

  it('reads a bi-weekly payslip written with Rs. and INR', () => {
    expect(
      parsePayslip([
        'Employee Name: Arjun Mehta',
        'Pay Frequency: Bi-Weekly',
        'Gross Pay: Rs. 42,000',
        'Year-to-date Gross: INR 4,62,000.00',
        'Pay Periods Completed: 11',
      ]),
    ).toEqual({
      employeeName: 'Arjun Mehta',
      payFrequency: 'BIWEEKLY',
      grossPay: 42000,
      ytdGross: 462000,
      periodsCompleted: 11,
    });
  });

  it.each(['₹85,000.00', 'Rs.85,000.00', 'Rs. 85,000', 'INR 85000.00', 'Z85,000.00 (₹ misread as a letter)'])(
    'reads 85000 from "Gross Pay: %s"',
    (amount) => {
      expect(parsePayslip([`Gross Pay: ${amount}`]).grossPay).toBe(85000);
    },
  );

  it('returns null for values the payslip does not carry, instead of guessing', () => {
    expect(parsePayslip(['YTD Gross (FY 2026-27):', 'Net Pay: 73,200.00', 'Pay Period: September 2026'])).toEqual({
      employeeName: null,
      payFrequency: null,
      grossPay: null,
      ytdGross: null, // not 27 from "2026-27"
      periodsCompleted: null,
    });
  });
});
