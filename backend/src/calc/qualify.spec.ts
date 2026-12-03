import type { CaseInput } from '../schemas';
import { qualify } from './qualify';

const applicant = {
  name: 'Priya Raman',
  occupation: 'Software Engineer',
  location: 'Chennai',
  employmentType: 'SALARIED',
};
const base: CaseInput = { applicant, incomeItems: [], variableIncome: [], debts: [], document: null };

describe('qualify: the whole case', () => {
  it('adds several income items: ₹60,000 monthly + ₹5,000 weekly + ₹1,20,000 yearly = ₹91,666.67', () => {
    const r = qualify(
      {
        ...base,
        incomeItems: [
          { type: 'BASE', amount: 60000, frequency: 'MONTHLY' },
          { type: 'OVERTIME', amount: 5000, frequency: 'WEEKLY' },
          { type: 'BONUS', amount: 120000, frequency: 'ANNUAL' },
        ],
      },
      [],
    );
    expect(r.qualifyingMonthlyIncome).toBeCloseTo(91666.67, 2);
    expect(r.incomeLines.map((l) => l.formula)).toEqual([
      '60,000 (already monthly)',
      '5,000 × 52 ÷ 12',
      '1,20,000 ÷ 12',
    ]);
  });

  it('two-year history replaces the current amount of the same type and flags a decline', () => {
    const r = qualify(
      {
        ...base,
        incomeItems: [
          { type: 'BASE', amount: 85000, frequency: 'MONTHLY' },
          { type: 'COMMISSION', amount: 20000, frequency: 'MONTHLY' },
        ],
        variableIncome: [{ type: 'COMMISSION', previousYear: 240000, recentYear: 180000 }],
      },
      [],
    );
    expect(r.incomeLines[1].replacedByHistory).toBe(true);
    expect(r.qualifyingMonthlyIncome).toBe(85000 + 15000);
    expect(r.flags.map((f) => f.code)).toContain('DECLINING_INCOME');
  });

  it('variable income without history is flagged', () => {
    const r = qualify({ ...base, incomeItems: [{ type: 'BONUS', amount: 120000, frequency: 'ANNUAL' }] }, []);
    expect(r.flags.map((f) => f.code)).toContain('NO_VARIABLE_HISTORY');
  });

  it('high DTI is flagged with its numbers; the status counts warnings', () => {
    const r = qualify(
      {
        ...base,
        incomeItems: [{ type: 'BASE', amount: 100000, frequency: 'MONTHLY' }],
        debts: [{ label: 'Home loan EMI', monthlyPayment: 50000 }],
      },
      [],
    );
    const dti = r.flags.find((f) => f.code === 'HIGH_DTI');
    expect(dti?.message).toBe('DTI is 50.0%, above the 45% limit (₹50,000 debt ÷ ₹1,00,000 income).');
    expect(r.status).toBe('1 item needs attention');
  });

  it('a clean case is ready for review', () => {
    const r = qualify(
      {
        ...base,
        incomeItems: [{ type: 'BASE', amount: 100000, frequency: 'MONTHLY' }],
        debts: [{ label: 'Car loan', monthlyPayment: 25000 }],
      },
      [],
    );
    expect(r.dti.dti).toBe(25);
    expect(r.status).toBe('Ready for underwriter review');
  });
});
