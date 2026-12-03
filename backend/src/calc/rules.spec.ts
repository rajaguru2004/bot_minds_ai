import { compareToBenchmark, percentile, pickBenchmark, type BenchmarkRow } from './benchmark';
import { calculateDti } from './dti';
import { qualifyVariableIncome } from './variable-income';

describe('variable income: 24-month average and the declining rule', () => {
  it('declining commission uses only the recent year (₹1,80,000 ÷ 12 = ₹15,000)', () => {
    const r = qualifyVariableIncome({ type: 'COMMISSION', previousYear: 240000, recentYear: 180000 });
    expect(r.average24).toBe(17500);
    expect(r.declining).toBe(true);
    expect(r.qualifying).toBe(15000);
    expect(r.formula).toBe('1,80,000 ÷ 12');
  });

  it('rising income uses the 24-month average', () => {
    const r = qualifyVariableIncome({ type: 'BONUS', previousYear: 100000, recentYear: 140000 });
    expect(r.declining).toBe(false);
    expect(r.qualifying).toBe(10000);
  });

  it('equal years are not declining', () => {
    expect(qualifyVariableIncome({ type: 'OVERTIME', previousYear: 60000, recentYear: 60000 }).declining).toBe(false);
  });
});

describe('DTI', () => {
  it('₹25,000 debt on ₹1,00,000 income is 25%, within the limit', () => {
    expect(calculateDti(25000, 100000)).toMatchObject({ dti: 25, overLimit: false });
  });

  it('50% is flagged as over the 45% limit', () => {
    expect(calculateDti(50000, 100000)).toMatchObject({ dti: 50, overLimit: true });
  });

  it('exactly 45% is not over the limit', () => {
    expect(calculateDti(45000, 100000).overLimit).toBe(false);
  });

  it('zero income never divides', () => {
    expect(calculateDti(10000, 0)).toMatchObject({ dti: null, overLimit: false });
  });
});

describe('salary benchmark', () => {
  const row: BenchmarkRow = {
    occupation: 'Software Engineer',
    location: 'Chennai',
    p10: 300000,
    median: 600000,
    p90: 1200000,
    sampleSize: 50,
    source: 'test',
    year: 2022,
  };
  const national: BenchmarkRow = { ...row, location: 'All India', p10: 350000 };

  it('percentile interpolates between values', () => {
    expect(percentile([10, 20, 30, 40], 50)).toBe(25);
    expect(percentile([40, 10, 30, 20], 0)).toBe(10);
    expect(percentile([10, 20, 30, 40], 100)).toBe(40);
  });

  it('flags pay below the 10th percentile', () => {
    expect(compareToBenchmark(200000, pickBenchmark([row], 'Software Engineer', 'Chennai')).belowP10).toBe(true);
  });

  it('above 2 × median fires on its own, independent of the 90th percentile', () => {
    const wide: BenchmarkRow = { ...row, p90: 2000000 };
    const r = compareToBenchmark(1300000, pickBenchmark([wide], 'Software Engineer', 'Chennai'));
    expect(r.aboveP90).toBe(false);
    expect(r.aboveTwiceMedian).toBe(true);
  });

  it('falls back to All India and says so', () => {
    const picked = pickBenchmark([row, national], 'Software Engineer', 'Pune');
    expect(picked.row?.location).toBe('All India');
    expect(picked.note).toMatch(/compared with All India/);
  });

  it('no data for the occupation means no benchmark, with a note', () => {
    expect(pickBenchmark([row], 'Chef', 'Chennai')).toEqual({
      row: null,
      note: 'No salary data for Chef; benchmark skipped.',
    });
  });
});
