/**
 * Input validation: the single source of truth for what is a valid case.
 *
 * The backend checks every request, even when the form already checked it,
 * because a server must never trust the browser.
 *
 * Receives: raw JSON from the frontend.
 * Returns:  the valid parts as typed values + a list of field errors
 *           ({ path: "incomeItems.1.hoursPerWeek", message: "..." }).
 * Used by:  ApplicationsService (live preview and every save).
 *
 * Each row is checked on its own, so one unfinished row never blocks the
 * live preview of the others; saving requires zero errors.
 */
import { z } from 'zod';

export const INCOME_TYPES = ['BASE', 'OVERTIME', 'BONUS', 'COMMISSION', 'RENTAL', 'OTHER'] as const;
export const FREQUENCIES = ['HOURLY', 'WEEKLY', 'BIWEEKLY', 'SEMIMONTHLY', 'MONTHLY', 'ANNUAL'] as const;
export const VARIABLE_TYPES = ['OVERTIME', 'BONUS', 'COMMISSION'] as const;
export const EMPLOYMENT_TYPES = ['SALARIED', 'HOURLY', 'SELF_EMPLOYED'] as const;

export type IncomeType = (typeof INCOME_TYPES)[number];
export type Frequency = (typeof FREQUENCIES)[number];
export type VariableType = (typeof VARIABLE_TYPES)[number];

// A rupee amount that must be present and above zero (e.g. -5000 is rejected).
const money = (label: string) =>
  z.number({ error: `${label} is required` }).positive(`${label} must be greater than 0`);

const yearTotal = (label: string) =>
  z.number({ error: `${label} is required` }).min(0, `${label} cannot be negative`);

export const ApplicantSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required'),
  occupation: z.string({ error: 'Choose an occupation' }).trim().min(1, 'Choose an occupation'),
  location: z.string({ error: 'Choose a city' }).trim().min(1, 'Choose a city'),
  employmentType: z.enum(EMPLOYMENT_TYPES, { error: 'Choose an employment type' }),
});

export const IncomeItemSchema = z
  .object({
    type: z.enum(INCOME_TYPES, { error: 'Choose an income type' }),
    amount: money('Amount'),
    frequency: z.enum(FREQUENCIES, {
      error: 'Unknown frequency. Use hourly, weekly, bi-weekly, semi-monthly, monthly or annual',
    }),
    hoursPerWeek: z
      .number({ error: 'Hours per week must be a number' })
      .positive('Hours per week must be greater than 0')
      .max(168, 'A week has only 168 hours')
      .nullish(),
  })
  .superRefine((item, ctx) => {
    // Never treat missing hours as zero: hourly pay cannot be converted without them.
    if (item.frequency === 'HOURLY' && item.hoursPerWeek == null) {
      ctx.addIssue({ code: 'custom', path: ['hoursPerWeek'], message: 'Hours per week is required for hourly pay' });
    }
  });

export const VariableIncomeSchema = z.object({
  type: z.enum(VARIABLE_TYPES, { error: 'Choose overtime, bonus or commission' }),
  previousYear: yearTotal('Previous year total'),
  recentYear: yearTotal('Most recent year total'),
});

export const DebtSchema = z.object({
  label: z.string({ error: 'Describe the debt' }).trim().min(1, 'Describe the debt'),
  monthlyPayment: money('Monthly payment'),
});

// Payslip values after the user has reviewed what OCR extracted.
export const DocumentSchema = z.object({
  fileName: z.string(),
  employeeName: z.string().nullable(),
  payFrequency: z.enum(FREQUENCIES).nullable(),
  grossPay: z.number().positive('Gross pay must be greater than 0').nullable(),
  ytdGross: z.number().min(0, 'YTD gross cannot be negative').nullable(),
  periodsCompleted: z.number().int('Pay periods must be a whole number').positive().nullable(),
});

export type ApplicantInput = { name: string; occupation: string; location: string; employmentType: string };
export type IncomeItemInput = z.infer<typeof IncomeItemSchema>;
export type VariableIncomeInput = z.infer<typeof VariableIncomeSchema>;
export type DebtInput = z.infer<typeof DebtSchema>;
export type DocumentInput = z.infer<typeof DocumentSchema>;

export interface CaseInput {
  applicant: ApplicantInput;
  incomeItems: IncomeItemInput[];
  variableIncome: VariableIncomeInput[];
  debts: DebtInput[];
  document: DocumentInput | null;
}

export interface FieldError {
  path: string;
  message: string;
}

export function validateCase(raw: unknown): { value: CaseInput; errors: FieldError[] } {
  const body = (raw ?? {}) as Record<string, unknown>;
  const errors: FieldError[] = [];

  function check<T>(schema: z.ZodType<T>, data: unknown, prefix: string): T | null {
    const parsed = schema.safeParse(data);
    if (parsed.success) return parsed.data;
    for (const issue of parsed.error.issues) {
      errors.push({ path: [prefix, ...issue.path].join('.'), message: issue.message });
    }
    return null;
  }

  function rows<T>(schema: z.ZodType<T>, list: unknown, prefix: string): T[] {
    const items = Array.isArray(list) ? list : [];
    return items.map((item, i) => check(schema, item, `${prefix}.${i}`)).filter((x): x is T => x !== null);
  }

  // Applicant fields are kept even while incomplete, so the benchmark can
  // still use occupation and city before the name is typed.
  const rawApplicant = (body.applicant ?? {}) as Record<string, unknown>;
  check(ApplicantSchema, rawApplicant, 'applicant');
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const applicant: ApplicantInput = {
    name: text(rawApplicant.name),
    occupation: text(rawApplicant.occupation),
    location: text(rawApplicant.location),
    employmentType: text(rawApplicant.employmentType),
  };

  const incomeItems = rows(IncomeItemSchema, body.incomeItems, 'incomeItems');
  if (!Array.isArray(body.incomeItems) || body.incomeItems.length === 0) {
    errors.push({ path: 'incomeItems', message: 'Add at least one income source' });
  }

  const variableIncome = rows(VariableIncomeSchema, body.variableIncome, 'variableIncome');
  const seen = new Set<string>();
  (Array.isArray(body.variableIncome) ? body.variableIncome : []).forEach((v: { type?: string }, i) => {
    if (v?.type && seen.has(v.type)) {
      errors.push({ path: `variableIncome.${i}.type`, message: 'This income type already has a history row' });
    }
    if (v?.type) seen.add(v.type);
  });

  const debts = rows(DebtSchema, body.debts, 'debts');
  const document = body.document ? check(DocumentSchema, body.document, 'document') : null;

  return { value: { applicant, incomeItems, variableIncome, debts, document }, errors };
}
