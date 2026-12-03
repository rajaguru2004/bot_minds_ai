/**
 * Qualification engine: runs every rule and assembles one result.
 *
 *   1. Convert each income item to monthly                 (income.ts)
 *   2. Apply 2-year history for overtime/bonus/commission  (variable-income.ts)
 *      A history row replaces the current-amount row of the same type.
 *   3. Qualifying monthly income = monthly items + history-based amounts
 *   4. DTI from monthly debts                              (dti.ts)
 *   5. Salary benchmark on annual BASE pay                 (benchmark.ts)
 *   6. Payslip YTD cross-check, if a payslip was attached  (ytd-check.ts)
 *   7. Flags (each with its reason and numbers) and checks that passed
 *
 * Receives: validated case input + benchmark rows for the applicant's occupation.
 * Returns:  everything the live summary and the report display.
 * Used by:  ApplicationsService (live preview and every save).
 */
import type { CaseInput, Frequency, IncomeType, VariableType } from '../schemas';
import { VARIABLE_TYPES } from '../schemas';
import { compareToBenchmark, pickBenchmark, type BenchmarkResult, type BenchmarkRow } from './benchmark';
import { calculateDti, DTI_LIMIT, type DtiResult } from './dti';
import { pct, rupees } from './format';
import { toMonthly } from './income';
import { qualifyVariableIncome, type VariableIncomeResult } from './variable-income';
import { verifyYtd } from './ytd-check';

export type FlagModule = 'income' | 'variable' | 'dti' | 'benchmark' | 'document';

export interface Flag {
  code: string;
  severity: 'warning' | 'info';
  module: FlagModule;
  message: string;
}

export interface IncomeLine {
  type: IncomeType;
  amount: number;
  frequency: Frequency;
  hoursPerWeek: number | null;
  monthly: number;
  formula: string;
  replacedByHistory: boolean;
}

export interface QualificationResult {
  incomeLines: IncomeLine[];
  variableIncome: VariableIncomeResult[];
  qualifyingMonthlyIncome: number;
  totalMonthlyDebt: number;
  dti: DtiResult;
  benchmark: BenchmarkResult | null;
  document: { fileName: string; verification: ReturnType<typeof verifyYtd> } | null;
  flags: Flag[];
  passed: string[];
  status: string;
}

export const INCOME_LABELS: Record<IncomeType, string> = {
  BASE: 'Base salary',
  OVERTIME: 'Overtime',
  BONUS: 'Bonus',
  COMMISSION: 'Commission',
  RENTAL: 'Rental income',
  OTHER: 'Other income',
};

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
const isVariable = (type: IncomeType): type is VariableType => (VARIABLE_TYPES as readonly string[]).includes(type);

export function qualify(input: CaseInput, benchmarkRows: BenchmarkRow[]): QualificationResult {
  const flags: Flag[] = [];
  const passed: string[] = [];

  // 1 + 2. Monthly conversion; history rows win over current amounts of the same type.
  const historyTypes = new Set<string>(input.variableIncome.map((v) => v.type));
  const incomeLines: IncomeLine[] = input.incomeItems.map((item) => ({
    type: item.type,
    amount: item.amount,
    frequency: item.frequency,
    hoursPerWeek: item.hoursPerWeek ?? null,
    ...toMonthly(item),
    replacedByHistory: historyTypes.has(item.type),
  }));
  const variableIncome = input.variableIncome.map(qualifyVariableIncome);

  for (const v of variableIncome) {
    if (v.declining) {
      flags.push({
        code: 'DECLINING_INCOME',
        severity: 'warning',
        module: 'variable',
        message: `${INCOME_LABELS[v.type]} fell from ${rupees(v.previousYear)} to ${rupees(v.recentYear)}; only the recent year counts (${rupees(v.qualifying)} a month).`,
      });
    }
  }
  for (const line of incomeLines) {
    if (isVariable(line.type) && !line.replacedByHistory) {
      flags.push({
        code: 'NO_VARIABLE_HISTORY',
        severity: 'warning',
        module: 'variable',
        message: `${INCOME_LABELS[line.type]} has no 2-year history, so the current amount is used as entered.`,
      });
    }
  }
  if (variableIncome.length > 0 && !variableIncome.some((v) => v.declining)) {
    passed.push('No declining variable income.');
  }

  // 3. Qualifying monthly income.
  const qualifyingMonthlyIncome =
    sum(incomeLines.filter((l) => !l.replacedByHistory).map((l) => l.monthly)) +
    sum(variableIncome.map((v) => v.qualifying));

  // 4. Debt-to-income.
  const totalMonthlyDebt = sum(input.debts.map((d) => d.monthlyPayment));
  const dti = calculateDti(totalMonthlyDebt, qualifyingMonthlyIncome);
  if (dti.dti === null) {
    flags.push({
      code: 'DTI_NO_INCOME',
      severity: 'warning',
      module: 'dti',
      message: 'DTI cannot be calculated because qualifying income is ₹0.',
    });
  } else if (dti.overLimit) {
    flags.push({
      code: 'HIGH_DTI',
      severity: 'warning',
      module: 'dti',
      message: `DTI is ${pct(dti.dti)}, above the ${DTI_LIMIT}% limit (${rupees(totalMonthlyDebt)} debt ÷ ${rupees(qualifyingMonthlyIncome)} income).`,
    });
  } else {
    passed.push(`DTI ${pct(dti.dti)} is within the ${DTI_LIMIT}% limit.`);
  }

  // 5. Salary benchmark on annual base pay.
  const annualBase = sum(incomeLines.filter((l) => l.type === 'BASE').map((l) => l.monthly)) * 12;
  let benchmark: BenchmarkResult | null = null;
  if (annualBase > 0 && input.applicant.occupation) {
    benchmark = compareToBenchmark(
      annualBase,
      pickBenchmark(benchmarkRows, input.applicant.occupation, input.applicant.location),
    );
    if (benchmark.note) {
      flags.push({
        code: benchmark.row ? 'BENCHMARK_FALLBACK' : 'NO_BENCHMARK',
        severity: 'info',
        module: 'benchmark',
        message: benchmark.note,
      });
    }
    const row = benchmark.row;
    if (row) {
      const where = `${row.occupation} in ${row.location}`;
      const base = `Annual base pay ${rupees(annualBase)}`;
      if (benchmark.belowP10) {
        flags.push({
          code: 'BELOW_P10',
          severity: 'warning',
          module: 'benchmark',
          message: `${base} is below the 10th percentile (${rupees(row.p10)}) for ${where}.`,
        });
      }
      if (benchmark.aboveP90) {
        flags.push({
          code: 'ABOVE_P90',
          severity: 'warning',
          module: 'benchmark',
          message: `${base} is above the 90th percentile (${rupees(row.p90)}) for ${where}.`,
        });
      }
      if (benchmark.aboveTwiceMedian) {
        flags.push({
          code: 'ABOVE_2X_MEDIAN',
          severity: 'warning',
          module: 'benchmark',
          message: `${base} is more than 2 × the median (${rupees(row.median)}) for ${where}.`,
        });
      }
      if (!benchmark.belowP10 && !benchmark.aboveP90 && !benchmark.aboveTwiceMedian) {
        passed.push(`Base pay is within the 10th–90th percentile range for ${where}.`);
      }
    }
  }

  // 6. Payslip year-to-date cross-check.
  let document: QualificationResult['document'] = null;
  if (input.document) {
    const verification = verifyYtd(input.document);
    document = { fileName: input.document.fileName, verification };
    if (verification.status === 'MISMATCH') {
      flags.push({ code: 'YTD_MISMATCH', severity: 'warning', module: 'document', message: verification.message });
    } else if (verification.status === 'UNVERIFIABLE') {
      flags.push({ code: 'YTD_UNVERIFIABLE', severity: 'info', module: 'document', message: verification.message });
    } else {
      passed.push('Payslip year-to-date figure matches gross pay × periods.');
    }
  }

  // 7. Overall status: a screening summary, never a loan decision.
  const warnings = flags.filter((f) => f.severity === 'warning').length;
  const status =
    warnings === 0
      ? 'Ready for underwriter review'
      : `${warnings} ${warnings === 1 ? 'item needs' : 'items need'} attention`;

  return {
    incomeLines,
    variableIncome,
    qualifyingMonthlyIncome,
    totalMonthlyDebt,
    dti,
    benchmark,
    document,
    flags,
    passed,
    status,
  };
}
