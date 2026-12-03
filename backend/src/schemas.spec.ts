import { validateCase } from './schemas';

const applicant = {
  name: 'Priya Raman',
  occupation: 'Software Engineer',
  location: 'Chennai',
  employmentType: 'SALARIED',
};
const paths = (raw: unknown) => validateCase(raw).errors.map((e) => `${e.path}: ${e.message}`);

describe('validateCase: backend input validation', () => {
  it('accepts a valid monthly salary', () => {
    const { errors, value } = validateCase({
      applicant,
      incomeItems: [{ type: 'BASE', amount: 60000, frequency: 'MONTHLY' }],
    });
    expect(errors).toEqual([]);
    expect(value.incomeItems).toHaveLength(1);
  });

  it('rejects a negative amount', () => {
    expect(paths({ applicant, incomeItems: [{ type: 'BASE', amount: -5000, frequency: 'MONTHLY' }] })).toContain(
      'incomeItems.0.amount: Amount must be greater than 0',
    );
  });

  it('rejects an unknown frequency', () => {
    const errors = paths({ applicant, incomeItems: [{ type: 'BASE', amount: 5000, frequency: 'DAILY' }] });
    expect(errors[0]).toMatch(/^incomeItems\.0\.frequency: Unknown frequency/);
  });

  it('rejects hourly pay without hours per week', () => {
    expect(paths({ applicant, incomeItems: [{ type: 'OVERTIME', amount: 500, frequency: 'HOURLY' }] })).toContain(
      'incomeItems.0.hoursPerWeek: Hours per week is required for hourly pay',
    );
  });

  it('rejects a missing amount', () => {
    expect(paths({ applicant, incomeItems: [{ type: 'BASE', frequency: 'MONTHLY' }] })).toContain(
      'incomeItems.0.amount: Amount is required',
    );
  });

  it('keeps valid rows when another row is unfinished', () => {
    const { value, errors } = validateCase({
      applicant,
      incomeItems: [
        { type: 'BASE', amount: 60000, frequency: 'MONTHLY' },
        { type: 'BONUS', frequency: 'ANNUAL' },
      ],
    });
    expect(value.incomeItems).toHaveLength(1);
    expect(errors.map((e) => e.path)).toEqual(['incomeItems.1.amount']);
  });

  it('requires at least one income source', () => {
    expect(paths({ applicant, incomeItems: [] })).toContain('incomeItems: Add at least one income source');
  });
});
