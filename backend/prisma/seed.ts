/**
 * Seeds the SalaryBenchmark table from a cited dataset. No salary number is typed by hand.
 *
 * Receives: prisma/data/Salary_Dataset_with_Extra_Features.csv, the Kaggle "Software Industry Salary
 *           Dataset - 2022" (salaries listed on glassdoor.co.in). Source, licence and limits: prisma/data/SOURCE.md.
 * Does:     keeps full-time rows with a plausible annual salary, groups them by occupation and location,
 *           and computes p10 / median / p90 with percentile() from src/calc/benchmark.ts. A location needs
 *           at least 10 rows; each occupation also gets an "All India" row over all of its rows.
 * Writes:   replaces every SalaryBenchmark row in one transaction (deleteMany + createMany).
 * Run:      cd backend && npx ts-node prisma/seed.ts
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';
import { ALL_INDIA, percentile } from '../src/calc/benchmark';

const CSV_FILE = join(__dirname, 'data', 'Salary_Dataset_with_Extra_Features.csv');
const SOURCE = 'Software Industry Salary Dataset - 2022 (Kaggle; salaries listed on glassdoor.co.in)';
const YEAR = 2022;
const MIN_SAMPLE = 10;
// Annual ₹ sanity bounds. Below 1,00,000 a year (8,333 a month) is most likely a monthly figure or a
// stipend; above 1,00,00,000 (1 crore) the file has a single 9-crore row, a data error.
const MIN_SALARY = 1_00_000;
const MAX_SALARY = 1_00_00_000;

// The dataset's "Job Roles" codes (its author's grouping of 1,084 job titles), as the job a person would pick.
const OCCUPATIONS: Record<string, string> = {
  SDE: 'Software Development Engineer',
  Android: 'Android Developer',
  Frontend: 'Front End Developer',
  Java: 'Java Developer',
  Testing: 'Test Engineer',
  IOS: 'iOS Developer',
  Backend: 'Backend Developer',
  Web: 'Web Developer',
  Python: 'Python Developer',
  Database: 'Database Administrator',
  Mobile: 'Mobile App Developer',
};

/** One CSV line → its fields. Handles quoted fields: `"Tata, Inc",3` → ["Tata, Inc", "3"]; `""` inside quotes is one `"`. */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted && c === '"' && line[i + 1] === '"') {
      field += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === ',' && !quoted) {
      fields.push(field);
      field = '';
    } else {
      field += c;
    }
  }
  fields.push(field);
  return fields;
}

function benchmarkRows() {
  // shortcut: one record per line; this file has no line breaks inside quoted fields (checked).
  const [header, ...records] = readFileSync(CSV_FILE, 'utf8').split(/\r?\n/).filter(Boolean).map(parseCsvLine);
  const column = (name: string) => {
    const index = header.indexOf(name);
    if (index === -1) throw new Error(`${CSV_FILE} has no "${name}" column`);
    return index;
  };
  const [SALARY, LOCATION, STATUS, ROLE] = ['Salary', 'Location', 'Employment Status', 'Job Roles'].map(column);

  // Each record is one company's average pay for one job title in one location. Every record counts once,
  // in its own location and in All India.
  const groups = new Map<string, { occupation: string; location: string; salaries: number[] }>();
  for (const record of records) {
    const occupation = OCCUPATIONS[record[ROLE]];
    const salary = Number(record[SALARY]);
    if (record[STATUS] !== 'Full Time' || !occupation || !(salary >= MIN_SALARY && salary <= MAX_SALARY)) continue;
    for (const location of [record[LOCATION], ALL_INDIA]) {
      const key = `${occupation} @ ${location}`;
      const group = groups.get(key) ?? { occupation, location, salaries: [] };
      group.salaries.push(salary);
      groups.set(key, group);
    }
  }

  // Percentiles by linear interpolation, rounded to whole rupees only at the end.
  // Example: salaries 3,00,000 · 4,00,000 · 5,00,000 · 6,00,000 → median = (4,00,000 + 5,00,000) ÷ 2 = 4,50,000.
  return [...groups.values()]
    .filter((group) => group.salaries.length >= MIN_SAMPLE)
    .map(({ occupation, location, salaries }) => ({
      occupation,
      location,
      p10: Math.round(percentile(salaries, 10)),
      median: Math.round(percentile(salaries, 50)),
      p90: Math.round(percentile(salaries, 90)),
      sampleSize: salaries.length,
      source: SOURCE,
      year: YEAR,
    }));
}

const prisma = new PrismaClient();

async function main() {
  const rows = benchmarkRows();
  // One transaction, so a failed insert never leaves the table empty.
  await prisma.$transaction([prisma.salaryBenchmark.deleteMany(), prisma.salaryBenchmark.createMany({ data: rows })]);
  console.table(rows.map(({ occupation, location, sampleSize, p10, median, p90 }) => ({ occupation, location, sampleSize, p10, median, p90 })));
  console.log(`Seeded ${rows.length} SalaryBenchmark rows (${new Set(rows.map((r) => r.occupation)).size} occupations).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
