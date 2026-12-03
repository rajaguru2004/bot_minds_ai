/**
 * Tests for ytd-check.ts: expected YTD = gross × periods, within 5% is a match.
 */
import { verifyYtd, YTD_TOLERANCE } from './ytd-check';

describe('verifyYtd', () => {
  it('matches when YTD equals gross × periods (85,000 × 6 = 5,10,000)', () => {
    const result = verifyYtd({ grossPay: 85000, periodsCompleted: 6, ytdGross: 510000 });
    expect(result).toMatchObject({
      status: 'MATCH',
      expected: 510000,
      actual: 510000,
      difference: 0,
      differencePct: 0,
      formula: '85,000 × 6',
    });
  });

  it('flags ₹4,20,000 against an expected ₹5,10,000 for human review, listing harmless causes', () => {
    const result = verifyYtd({ grossPay: 85000, periodsCompleted: 6, ytdGross: 420000 });
    expect(result.status).toBe('MISMATCH');
    expect(result.difference).toBe(-90000); // 4,20,000 − 5,10,000
    expect(result.differencePct).toBeCloseTo(-17.647, 3); // −90,000 ÷ 5,10,000 × 100
    expect(result.message).toContain('₹90,000 (17.6%) below the expected 85,000 × 6 = ₹5,10,000');
    expect(result.message).toContain('Needs human review');
    for (const cause of ['mid-year raise', 'bonus or arrears', 'partial first month', 'April–March financial year']) {
      expect(result.message).toContain(cause);
    }
    expect(result.message).not.toMatch(/fraud/i);
  });

  it('treats exactly 5% off as a match and just over 5% as a mismatch', () => {
    expect(YTD_TOLERANCE).toBe(0.05);
    expect(verifyYtd({ grossPay: 85000, periodsCompleted: 6, ytdGross: 535500 }).status).toBe('MATCH'); // +25,500 = 5%
    expect(verifyYtd({ grossPay: 85000, periodsCompleted: 6, ytdGross: 535501 }).status).toBe('MISMATCH');
  });

  it('cannot verify when pay periods are missing, and says what is missing', () => {
    const result = verifyYtd({ grossPay: 85000, periodsCompleted: null, ytdGross: 510000 });
    expect(result).toMatchObject({ status: 'UNVERIFIABLE', expected: null, difference: null, formula: null });
    expect(result.message).toContain('pay periods completed not found');
  });

  it('cannot verify (and never divides by zero) when gross pay is 0', () => {
    expect(verifyYtd({ grossPay: 0, periodsCompleted: 6, ytdGross: 510000 }).status).toBe('UNVERIFIABLE');
  });
});
