import { toMonthly } from './income';

describe('toMonthly: the six frequency rules', () => {
  it('weekly: amount × 52 ÷ 12', () => {
    const r = toMonthly({ amount: 5000, frequency: 'WEEKLY' });
    expect(r.monthly).toBeCloseTo(21666.67, 2);
    expect(r.formula).toBe('5,000 × 52 ÷ 12');
  });

  it('annual: amount ÷ 12', () => {
    const r = toMonthly({ amount: 120000, frequency: 'ANNUAL' });
    expect(r.monthly).toBe(10000);
    expect(r.formula).toBe('1,20,000 ÷ 12');
  });

  it('hourly: rate × hours per week × 52 ÷ 12', () => {
    const r = toMonthly({ amount: 500, frequency: 'HOURLY', hoursPerWeek: 40 });
    expect(r.monthly).toBeCloseTo(86666.67, 2);
    expect(r.formula).toBe('500 × 40 × 52 ÷ 12');
  });

  it('bi-weekly (every two weeks): amount × 26 ÷ 12', () => {
    expect(toMonthly({ amount: 5000, frequency: 'BIWEEKLY' }).monthly).toBeCloseTo(10833.33, 2);
  });

  it('semi-monthly (twice a month): amount × 2', () => {
    expect(toMonthly({ amount: 30000, frequency: 'SEMIMONTHLY' }).monthly).toBe(60000);
  });

  it('monthly: unchanged', () => {
    expect(toMonthly({ amount: 60000, frequency: 'MONTHLY' }).monthly).toBe(60000);
  });

  it('hourly without hours is refused, never treated as zero', () => {
    expect(() => toMonthly({ amount: 500, frequency: 'HOURLY' })).toThrow('Hours per week is required');
  });
});
