/**
 * Salary benchmark (Module 6).
 *
 * Compares the applicant's annual BASE pay with real salary percentiles for
 * their occupation and location. Three checks, each judged on its own:
 *   1. below the 10th percentile
 *   2. above the 90th percentile
 *   3. more than 2 × the local median (fires even when check 2 also fires)
 *
 * Receives: annual base pay + benchmark rows for the occupation (from the DB).
 * Returns:  the matched row, which checks fired, and a note when we had to
 *           fall back to All India figures or had no data at all.
 * Used by:  qualify.ts; percentile() is also used by prisma/seed.ts.
 */

export interface BenchmarkRow {
  occupation: string;
  location: string;
  p10: number;
  median: number;
  p90: number;
  sampleSize: number;
  source: string;
  year: number;
}

export interface BenchmarkResult {
  annualBase: number;
  row: BenchmarkRow | null;
  note: string | null;
  belowP10: boolean;
  aboveP90: boolean;
  aboveTwiceMedian: boolean;
}

export const ALL_INDIA = 'All India';

/**
 * Percentile with linear interpolation; p runs from 0 to 100.
 * Example: percentile([10, 20, 30, 40], 50) = 25.
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) throw new Error('percentile() needs at least one value');
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (rank - lower);
}

/** Finds the row for the applicant's city, else the All India row for the same occupation (and says so). */
export function pickBenchmark(
  rows: BenchmarkRow[],
  occupation: string,
  location: string,
): { row: BenchmarkRow | null; note: string | null } {
  const exact = rows.find((r) => r.occupation === occupation && r.location === location);
  if (exact) return { row: exact, note: null };

  const national = rows.find((r) => r.occupation === occupation && r.location === ALL_INDIA);
  if (national) {
    return { row: national, note: `No salary data for ${occupation} in ${location}; compared with All India figures.` };
  }
  return { row: null, note: `No salary data for ${occupation}; benchmark skipped.` };
}

export function compareToBenchmark(
  annualBase: number,
  picked: { row: BenchmarkRow | null; note: string | null },
): BenchmarkResult {
  const { row, note } = picked;
  if (!row) {
    return { annualBase, row: null, note, belowP10: false, aboveP90: false, aboveTwiceMedian: false };
  }
  return {
    annualBase,
    row,
    note,
    belowP10: annualBase < row.p10,
    aboveP90: annualBase > row.p90,
    // Independent of the percentile checks: pay far above the local median deserves a second look.
    aboveTwiceMedian: annualBase > 2 * row.median,
  };
}
