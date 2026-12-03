/**
 * Salary benchmark data (Module 6, data side).
 *
 * Reads the SalaryBenchmark table that prisma/seed.ts fills from a cited
 * open dataset. The comparison rules themselves live in calc/benchmark.ts.
 *
 * options():         occupations and cities for the form's dropdowns.
 * rowsFor(occupation): every location row for one occupation, for qualify().
 */
import { Injectable } from '@nestjs/common';
import { ALL_INDIA, type BenchmarkRow } from '../calc/benchmark';
import { PrismaService } from '../prisma.service';

@Injectable()
export class BenchmarksService {
  constructor(private readonly prisma: PrismaService) {}

  async options() {
    const rows = await this.prisma.salaryBenchmark.findMany({ select: { occupation: true, location: true } });
    const unique = (values: string[]) => [...new Set(values)].sort();
    return {
      occupations: unique(rows.map((r) => r.occupation)),
      locations: unique(rows.map((r) => r.location).filter((l) => l !== ALL_INDIA)),
    };
  }

  rowsFor(occupation: string): Promise<BenchmarkRow[]> {
    if (!occupation) return Promise.resolve([]);
    return this.prisma.salaryBenchmark.findMany({ where: { occupation } });
  }
}
